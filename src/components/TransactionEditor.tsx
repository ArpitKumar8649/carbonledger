import { motion, AnimatePresence } from "motion/react";
import { Transaction } from "../types";

interface TransactionEditorProps {
  editingTransaction: {
    nodeIdx: number;
    transIdx: number;
    transaction: Transaction;
  } | null;
  onSave: (updated: {
    nodeIdx: number;
    transIdx: number;
    transaction: Transaction;
  }) => void;
  onClose: () => void;
  onChange: (updated: {
    nodeIdx: number;
    transIdx: number;
    transaction: Transaction;
  }) => void;
}

export default function TransactionEditor({
  editingTransaction,
  onSave,
  onClose,
  onChange,
}: TransactionEditorProps) {
  if (!editingTransaction) return null;

  return (
    <AnimatePresence>
      {editingTransaction && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#0a1418] border border-[#1b343e] rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl relative"
          >
            <div className="w-12 h-1.5 bg-[#1b343e] rounded-full mx-auto mb-6 sm:hidden" />

            <h3 className="text-xl font-display text-white font-medium mb-4">
              Edit Transaction
            </h3>

            <div className="space-y-4">
              <div>
                <label className="text-xs uppercase font-mono text-[#7ea0aa] block mb-2">
                  Category
                </label>
                <select
                  value={editingTransaction.transaction.category}
                  onChange={(e) =>
                    onChange({
                      ...editingTransaction,
                      transaction: {
                        ...editingTransaction.transaction,
                        category: e.target.value,
                      },
                    })
                  }
                  className="w-full bg-[#0d1c21] border border-[#203c46] rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="Transport">Transport</option>
                  <option value="Food">Food</option>
                  <option value="Shopping">Shopping</option>
                  <option value="Energy">Energy</option>
                </select>
              </div>

              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="text-xs uppercase font-mono text-[#7ea0aa] block mb-2">
                    Quantity
                  </label>
                  <input
                    type="number"
                    value={editingTransaction.transaction.quantity}
                    onChange={(e) =>
                      onChange({
                        ...editingTransaction,
                        transaction: {
                          ...editingTransaction.transaction,
                          quantity: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full bg-[#0d1c21] border border-[#203c46] rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="w-1/3">
                  <label className="text-xs uppercase font-mono text-[#7ea0aa] block mb-2">
                    Unit
                  </label>
                  <input
                    type="text"
                    value={editingTransaction.transaction.unit}
                    onChange={(e) =>
                      onChange({
                        ...editingTransaction,
                        transaction: {
                          ...editingTransaction.transaction,
                          unit: e.target.value,
                        },
                      })
                    }
                    className="w-full bg-[#0d1c21] border border-[#203c46] rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="pt-4 flex gap-3">
                <button
                  onClick={onClose}
                  className="flex-1 py-3 px-4 rounded-xl border border-[#1b343e] text-white hover:bg-[#122229] transition font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={() => onSave(editingTransaction)}
                  className="flex-1 py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#070d10] transition font-bold"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
