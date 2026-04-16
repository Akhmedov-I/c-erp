import {
  collection, doc, getDoc, getDocs, setDoc, updateDoc, 
  deleteDoc, query, where, orderBy, serverTimestamp, runTransaction
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { ClientContract, ActOfWork, BillingMilestone } from '@/types/revenue';

// ==========================================
// CLIENT CONTRACTS
// ==========================================
const CONTRACTS_COL = 'client_contracts';

export async function createClientContract(data: Omit<ClientContract, 'id' | 'createdAt' | 'updatedAt'>) {
  const ref = doc(collection(db, CONTRACTS_COL));
  const newContract: ClientContract = {
    ...data,
    id: ref.id,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  await setDoc(ref, newContract);
  return newContract;
}

export async function getClientContracts() {
  const q = query(collection(db, CONTRACTS_COL), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map(d => d.data() as ClientContract);
}

export async function getClientContract(id: string) {
  const snap = await getDoc(doc(db, CONTRACTS_COL, id));
  if (!snap.exists()) throw new Error('Contract not found');
  return snap.data() as ClientContract;
}

export async function updateClientContract(id: string, updates: Partial<ClientContract>) {
  const ref = doc(db, CONTRACTS_COL, id);
  await updateDoc(ref, {
    ...updates,
    updatedAt: new Date().toISOString(),
  });
}

// ==========================================
// ACTS OF WORK (Ф2 / Ф3)
// ==========================================
const ACTS_COL = 'acts_of_work';

export async function createActOfWork(data: Omit<ActOfWork, 'id' | 'createdAt' | 'updatedAt'>) {
  const ref = doc(collection(db, ACTS_COL));
  const newAct: ActOfWork = {
    ...data,
    id: ref.id,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  await setDoc(ref, newAct);
  return newAct;
}

export async function getActsByContract(contractId: string) {
  const q = query(
    collection(db, ACTS_COL), 
    where('contractId', '==', contractId),
    orderBy('createdAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => d.data() as ActOfWork);
}

// ==========================================
// BILLING MILESTONES
// ==========================================
const MILESTONES_COL = 'billing_milestones';

export async function createMilestone(data: Omit<BillingMilestone, 'id'>) {
  const ref = doc(collection(db, MILESTONES_COL));
  const newMs: BillingMilestone = {
    ...data,
    id: ref.id,
  };
  await setDoc(ref, newMs);
  return newMs;
}

export async function getMilestones(contractId: string) {
  const q = query(
    collection(db, MILESTONES_COL),
    where('contractId', '==', contractId),
    orderBy('expectedDate', 'asc')
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => d.data() as BillingMilestone);
}
