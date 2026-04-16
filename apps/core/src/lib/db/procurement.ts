// ============================================================
// PROCUREMENT — Firestore CRUD Layer
// All collections: purchase_requests, lots, vendors, rfqs,
// commercial_proposals, comparison_sheets, purchase_orders,
// deliveries, service_acts
// ============================================================
import {
  collection, doc, addDoc, updateDoc, getDoc, getDocs,
  query, where, orderBy, limit, serverTimestamp, onSnapshot,
  Timestamp, QueryConstraint,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type {
  PurchaseRequest, Lot, Vendor, RFQ, CommercialProposal,
  ComparisonSheet, PurchaseOrder, Delivery, ServiceAct, ProcurementKPIs,
} from '@/types/procurement';

// ─── Helpers ─────────────────────────────────────────────────
function toData(snap: any) {
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as any;
}

function toDocs(snap: any) {
  return snap.docs.map((d: any) => ({ id: d.id, ...d.data() }));
}

// ─── Purchase Requests ─────────────────────────────────────
const PR_COL = 'purchase_requests';

export async function createPurchaseRequest(pr: Omit<PurchaseRequest, 'id' | 'createdAt' | 'updatedAt'>) {
  const ref = await addDoc(collection(db, PR_COL), {
    ...pr,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updatePurchaseRequest(id: string, data: Partial<PurchaseRequest>) {
  await updateDoc(doc(db, PR_COL, id), { ...data, updatedAt: serverTimestamp() });
}

export async function getPurchaseRequest(id: string): Promise<PurchaseRequest | null> {
  return toData(await getDoc(doc(db, PR_COL, id)));
}

export async function getPurchaseRequests(
  projectId?: string,
  statuses?: string[]
): Promise<PurchaseRequest[]> {
  const constraints: QueryConstraint[] = [orderBy('createdAt', 'desc')];
  if (projectId) constraints.push(where('projectId', '==', projectId));
  if (statuses?.length) constraints.push(where('status', 'in', statuses));
  const snap = await getDocs(query(collection(db, PR_COL), ...constraints));
  return toDocs(snap);
}

export function subscribePurchaseRequests(
  callback: (prs: PurchaseRequest[]) => void,
  projectId?: string
) {
  const constraints: QueryConstraint[] = [orderBy('createdAt', 'desc'), limit(100)];
  if (projectId) constraints.push(where('projectId', '==', projectId));
  return onSnapshot(
    query(collection(db, PR_COL), ...constraints),
    (snap) => callback(toDocs(snap)),
    () => {
      console.warn('PR subscription: permissions denied (expected until production rules).');
      callback([]);
    }
  );
}

// ─── Lots ──────────────────────────────────────────────────
const LOT_COL = 'lots';

export async function createLot(lot: Omit<Lot, 'id' | 'createdAt'>) {
  const ref = await addDoc(collection(db, LOT_COL), { ...lot, createdAt: serverTimestamp() });
  return ref.id;
}

export async function getLotsByPR(prId: string): Promise<Lot[]> {
  const snap = await getDocs(query(collection(db, LOT_COL), where('prId', '==', prId)));
  return toDocs(snap);
}

// ─── Vendors ───────────────────────────────────────────────
const VENDOR_COL = 'vendors';

export async function createVendor(vendor: Omit<Vendor, 'id' | 'createdAt' | 'updatedAt'>) {
  const ref = await addDoc(collection(db, VENDOR_COL), {
    ...vendor,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateVendor(id: string, data: Partial<Vendor>) {
  await updateDoc(doc(db, VENDOR_COL, id), { ...data, updatedAt: serverTimestamp() });
}

export async function getVendors(
  status?: string,
  category?: string
): Promise<Vendor[]> {
  const constraints: QueryConstraint[] = [orderBy('legalName')];
  if (status) constraints.push(where('status', '==', status));
  if (category) constraints.push(where('categories', 'array-contains', category));
  const snap = await getDocs(query(collection(db, VENDOR_COL), ...constraints));
  return toDocs(snap);
}

export function subscribeVendors(callback: (vendors: Vendor[]) => void) {
  return onSnapshot(
    query(collection(db, VENDOR_COL), orderBy('legalName'), limit(500)),
    (snap) => callback(toDocs(snap)),
    () => {
      console.warn('Vendor subscription: permissions denied (expected until production rules).');
      callback([]);
    }
  );
}

// ─── RFQs ──────────────────────────────────────────────────
const RFQ_COL = 'rfqs';

export async function createRFQ(rfq: Omit<RFQ, 'id' | 'createdAt'>) {
  const ref = await addDoc(collection(db, RFQ_COL), { ...rfq, createdAt: serverTimestamp() });
  return ref.id;
}

export async function updateRFQ(id: string, data: Partial<RFQ>) {
  await updateDoc(doc(db, RFQ_COL, id), data);
}

export async function getRFQsByLot(lotId: string): Promise<RFQ[]> {
  const snap = await getDocs(query(collection(db, RFQ_COL), where('lotId', '==', lotId)));
  return toDocs(snap);
}

// ─── Commercial Proposals ──────────────────────────────────
const KP_COL = 'commercial_proposals';

export async function createProposal(kp: Omit<CommercialProposal, 'id'>) {
  const ref = await addDoc(collection(db, KP_COL), kp);
  return ref.id;
}

export async function getProposalsByRFQ(rfqId: string): Promise<CommercialProposal[]> {
  const snap = await getDocs(query(collection(db, KP_COL), where('rfqId', '==', rfqId)));
  return toDocs(snap);
}

// ─── Comparison Sheets ─────────────────────────────────────
const CS_COL = 'comparison_sheets';

export async function createComparisonSheet(cs: Omit<ComparisonSheet, 'id'>) {
  const ref = await addDoc(collection(db, CS_COL), cs);
  return ref.id;
}

export async function updateComparisonSheet(id: string, data: Partial<ComparisonSheet>) {
  await updateDoc(doc(db, CS_COL, id), data);
}

export async function updateProposal(id: string, data: Partial<CommercialProposal>) {
  await updateDoc(doc(db, KP_COL, id), data);
}

export function subscribeAllProposals(callback: (proposals: CommercialProposal[]) => void) {
  return onSnapshot(
    query(collection(db, KP_COL), orderBy('submittedAt', 'desc'), limit(200)),
    (snap) => callback(toDocs(snap)),
    () => { callback([]); }
  );
}

export function subscribeComparisonSheets(callback: (sheets: ComparisonSheet[]) => void) {
  return onSnapshot(
    query(collection(db, CS_COL), orderBy('preparedAt', 'desc'), limit(200)),
    (snap) => callback(toDocs(snap)),
    () => { callback([]); }
  );
}

export async function getComparisonSheetsByLot(lotId: string): Promise<ComparisonSheet[]> {
  const snap = await getDocs(query(collection(db, CS_COL), where('lotId', '==', lotId)));
  return toDocs(snap);
}

// ─── Purchase Orders ───────────────────────────────────────
const PO_COL = 'purchase_orders';

export async function createPurchaseOrder(po: Omit<PurchaseOrder, 'id' | 'createdAt' | 'updatedAt'>) {
  const ref = await addDoc(collection(db, PO_COL), {
    ...po,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updatePurchaseOrder(id: string, data: Partial<PurchaseOrder>) {
  await updateDoc(doc(db, PO_COL, id), { ...data, updatedAt: serverTimestamp() });
}

export async function getPurchaseOrders(projectId?: string): Promise<PurchaseOrder[]> {
  const constraints: QueryConstraint[] = [orderBy('createdAt', 'desc')];
  if (projectId) constraints.push(where('projectId', '==', projectId));
  const snap = await getDocs(query(collection(db, PO_COL), ...constraints));
  return toDocs(snap);
}

export function subscribePurchaseOrders(
  callback: (orders: PurchaseOrder[]) => void,
  projectId?: string
) {
  const constraints: QueryConstraint[] = [orderBy('createdAt', 'desc'), limit(200)];
  if (projectId) constraints.push(where('projectId', '==', projectId));
  return onSnapshot(
    query(collection(db, PO_COL), ...constraints),
    (snap) => callback(toDocs(snap)),
    () => {
      console.warn('PO subscription: permissions denied (expected until production rules).');
      callback([]);
    }
  );
}

// ─── Deliveries ────────────────────────────────────────────
const DEL_COL = 'deliveries';

export async function createDelivery(del: Omit<Delivery, 'id' | 'createdAt' | 'updatedAt'>) {
  const ref = await addDoc(collection(db, DEL_COL), {
    ...del,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateDelivery(id: string, data: Partial<Delivery>) {
  await updateDoc(doc(db, DEL_COL, id), { ...data, updatedAt: serverTimestamp() });
}

export async function getDeliveries(poId?: string): Promise<Delivery[]> {
  const constraints: QueryConstraint[] = [orderBy('createdAt', 'desc')];
  if (poId) constraints.push(where('poId', '==', poId));
  const snap = await getDocs(query(collection(db, DEL_COL), ...constraints));
  return toDocs(snap);
}

export function subscribeDeliveries(callback: (deliveries: Delivery[]) => void, poId?: string) {
  const constraints: QueryConstraint[] = [orderBy('createdAt', 'desc')];
  if (poId) constraints.push(where('poId', '==', poId));
  return onSnapshot(
    query(collection(db, DEL_COL), ...constraints),
    (snap) => callback(toDocs(snap)),
    () => {
      console.warn('Delivery subscription: permissions denied (expected until production rules).');
      callback([]);
    }
  );
}

// ─── Service Acts ──────────────────────────────────────────
const ACT_COL = 'service_acts';

export async function createServiceAct(act: Omit<ServiceAct, 'id' | 'createdAt' | 'updatedAt'>) {
  const ref = await addDoc(collection(db, ACT_COL), {
    ...act,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateServiceAct(id: string, data: Partial<ServiceAct>) {
  await updateDoc(doc(db, ACT_COL, id), { ...data, updatedAt: serverTimestamp() });
}

export async function getServiceActsByPO(poId: string): Promise<ServiceAct[]> {
  const snap = await getDocs(query(collection(db, ACT_COL), where('poId', '==', poId)));
  return toDocs(snap);
}

export function subscribeServiceActs(callback: (acts: ServiceAct[]) => void) {
  return onSnapshot(
    query(collection(db, ACT_COL), orderBy('createdAt', 'desc'), limit(200)),
    (snap) => callback(toDocs(snap)),
    () => {
      console.warn('ServiceAct subscription: permissions denied.');
      callback([]);
    }
  );
}

// ─── RFQ Subscriptions ─────────────────────────────────────

export function subscribeRFQs(callback: (rfqs: RFQ[]) => void) {
  return onSnapshot(
    query(collection(db, RFQ_COL), orderBy('createdAt', 'desc'), limit(200)),
    (snap) => callback(toDocs(snap)),
    () => {
      console.warn('RFQ subscription: permissions denied.');
      callback([]);
    }
  );
}

// ─── Proposals Subscriptions ───────────────────────────────

export function subscribeProposalsByRFQ(
  rfqId: string,
  callback: (proposals: CommercialProposal[]) => void
) {
  return onSnapshot(
    query(collection(db, KP_COL), where('rfqId', '==', rfqId)),
    (snap) => callback(toDocs(snap)),
    () => {
      console.warn('Proposal subscription: permissions denied.');
      callback([]);
    }
  );
}

// ─── Auto-generate sequential numbers ─────────────────────
export async function generateDocNumber(
  prefix: 'PR' | 'LOT' | 'RFQ' | 'PO' | 'DEL' | 'AVR',
  year?: number
): Promise<string> {
  const y = year ?? new Date().getFullYear();
  const colMap: Record<string, string> = {
    PR: PR_COL, LOT: LOT_COL, RFQ: RFQ_COL,
    PO: PO_COL, DEL: DEL_COL, AVR: ACT_COL,
  };
  const snap = await getDocs(collection(db, colMap[prefix]));
  const seq = String(snap.size + 1).padStart(4, '0');
  return `${prefix}-${y}-${seq}`;
}
