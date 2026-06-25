import { getFirestore } from "firebase-admin/firestore";

export async function getWeekOverWeekByCategory(uid: string) {
  const db = getFirestore();
  const now = new Date();
  const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
  const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const snapshot = await db.collection("users").doc(uid).collection("transactions")
    .where("date", ">=", twoWeeksAgo)
    .get();

  const categories: Record<string, { this_week: number; last_week: number }> = {};

  snapshot.forEach(doc => {
    const data = doc.data();
    let ts = new Date();
    if (data.date?.toDate) {
      ts = data.date.toDate();
    } else if (typeof data.date === "string") {
      ts = new Date(data.date);
    }
    
    const cat = data.category || "Other";
    const co2 = data.co2_kg || 0;

    if (!categories[cat]) {
      categories[cat] = { this_week: 0, last_week: 0 };
    }

    if (ts >= oneWeekAgo) {
      categories[cat].this_week += co2;
    } else {
      categories[cat].last_week += co2;
    }
  });

  let biggestMover = { category: "None", this_week_kg: 0, last_week_kg: 0, delta_kg: 0, delta_pct: 0 };
  let maxDelta = -1;

  for (const [cat, data] of Object.entries(categories)) {
    const delta = data.this_week - data.last_week;
    if (delta > maxDelta) {
      maxDelta = delta;
      const pct = data.last_week > 0 ? (delta / data.last_week) * 100 : (data.this_week > 0 ? 100 : 0);
      biggestMover = {
        category: cat,
        this_week_kg: parseFloat(data.this_week.toFixed(2)),
        last_week_kg: parseFloat(data.last_week.toFixed(2)),
        delta_kg: parseFloat(delta.toFixed(2)),
        delta_pct: parseFloat(pct.toFixed(1))
      };
    }
  }

  return biggestMover;
}

export async function getMonthProjection(uid: string) {
  const db = getFirestore();
  const userDoc = await db.collection("users").doc(uid).get();
  const current_month_total_kg = userDoc.data()?.current_month_total_kg || 0;
  const monthly_budget_kg = userDoc.data()?.monthly_budget_kg || 250;

  const now = new Date();
  const dayOfMonth = now.getDate();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();

  const projected_month_end_kg = (current_month_total_kg / dayOfMonth) * daysInMonth;
  const on_track = projected_month_end_kg <= monthly_budget_kg;

  return {
    month_to_date_kg: parseFloat(current_month_total_kg.toFixed(2)),
    projected_month_end_kg: parseFloat(projected_month_end_kg.toFixed(2)),
    monthly_budget_kg,
    on_track
  };
}

export async function getTopTransactionsInCategory(uid: string, category: string, limit = 3) {
  const db = getFirestore();
  if (category === "None") return [];
  
  const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const snapshot = await db.collection("users").doc(uid).collection("transactions")
    .where("category", "==", category)
    .get();

  const transactions: any[] = [];
  snapshot.forEach(doc => {
    const data = doc.data();
    let ts = new Date();
    if (data.date?.toDate) {
      ts = data.date.toDate();
    } else if (typeof data.date === "string") {
      ts = new Date(data.date);
    }

    if (ts >= oneWeekAgo) {
      transactions.push(data);
    }
  });

  // Sort locally by co2_kg descending (Firestore requires composite index if sorting by different field)
  transactions.sort((a, b) => (b.co2_kg || 0) - (a.co2_kg || 0));

  return transactions.slice(0, limit).map(t => ({
    description: t.description || t.subcategory || "Activity",
    co2_kg: t.co2_kg,
    subcategory: t.subcategory
  }));
}
