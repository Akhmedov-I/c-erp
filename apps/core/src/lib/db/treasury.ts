// ============================================================
// TREASURY — Firestore CRUD Layer
// ============================================================
import {
  collection, doc, addDoc, updateDoc, getDoc, getDocs,
  query, where, orderBy, limit, serverTimestamp, onSnapshot,
  QueryConstraint,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { PaymentRequest, BankAccount } from '@/types/treasury';

function toDocs(snap: any) {
  return snap.docs.map((d: any) => ({ id: d.id, ...d.data() }));
}
function toData(snap: any) {
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as any;
}

// ─── Payment Requests ──────────────────────────────────────
const PRQ_COL = 'payment_requests';

export async function createPaymentRequest(prq: Omit<PaymentRequest, 'id' | 'createdAt' | 'updatedAt'>) {
  const ref = await addDoc(collection(db, PRQ_COL), {
    ...prq,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updatePaymentRequest(id: string, data: Partial<PaymentRequest>) {
  await updateDoc(doc(db, PRQ_COL, id), { ...data, updatedAt: serverTimestamp() });
}

export async function getPaymentRequest(id: string) {
  return toData(await getDoc(doc(db, PRQ_COL, id)));
}

export async function getPaymentRequests(
  statuses?: string[],
  projectId?: string
): Promise<PaymentRequest[]> {
  const constraints: QueryConstraint[] = [orderBy('createdAt', 'desc')];
  if (statuses?.length) constraints.push(where('status', 'in', statuses));
  if (projectId) constraints.push(where('projectId', '==', projectId));
  const snap = await getDocs(query(collection(db, PRQ_COL), ...constraints));
  return toDocs(snap);
}

export function subscribePaymentRequests(
  callback: (items: PaymentRequest[]) => void,
  statuses?: string[]
) {
  const constraints: QueryConstraint[] = [orderBy('createdAt', 'desc'), limit(200)];
  if (statuses?.length) constraints.push(where('status', 'in', statuses));
  return onSnapshot(
    query(collection(db, PRQ_COL), ...constraints),
    (snap) => callback(toDocs(snap)),
    (err) => {
      console.error('Error in PRQ subscription:', err);
      callback([]);
    }
  );
}

// ─── Bank Accounts ─────────────────────────────────────────
const ACC_COL = 'bank_accounts';

export async function getBankAccounts(): Promise<BankAccount[]> {
  const snap = await getDocs(query(collection(db, ACC_COL), where('isActive', '==', true)));
  return toDocs(snap);
}

export function subscribeBankAccounts(callback: (accounts: BankAccount[]) => void) {
  return onSnapshot(
    query(collection(db, ACC_COL), where('isActive', '==', true), orderBy('currency')),
    (snap) => callback(toDocs(snap)),
    (err) => {
      console.error('Error in Bank Accounts subscription:', err);
      callback([]);
    }
  );
}

export async function updateAccountBalance(id: string, balance: number, reserved: number) {
  await updateDoc(doc(db, ACC_COL, id), { balance, reserved, updatedAt: serverTimestamp() });
}

export async function generatePRQNumber(): Promise<string> {
  const y = new Date().getFullYear();
  const snap = await getDocs(collection(db, PRQ_COL));
  return `PRQ-${y}-${String(snap.size + 1).padStart(4, '0')}`;
}
