import { type SyncRecord, syncMerge } from '@lior-apps/app-kit';
import {
  collection,
  doc,
  type FirebaseFirestoreTypes,
  getDocsFromServer,
  getFirestore,
  onSnapshot,
  runTransaction,
  writeBatch,
} from '@react-native-firebase/firestore';
import { flushCommerce, useCommerceStore } from '../state/commerceStore';
import { applyProgress } from './progress';
import { readRecord, storedRecord } from './records';

export function startSync(uid: string, report: (message: string | null) => void) {
  const database = getFirestore();
  const records = collection(database, 'users', uid, 'evade', 'state', 'records');
  let stopped = false;
  let queue = Promise.resolve();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      queue = queue
        .then(sync)
        .catch(() => report('Could not sync data. Check your connection and retry.'));
    }, 250);
  };
  async function sync() {
    if (stopped) return;
    const snapshot: FirebaseFirestoreTypes.QuerySnapshot = await getDocsFromServer(records);
    if (stopped) return;
    const result = syncMerge(
      useCommerceStore.getState().records,
      snapshot.docs.map((d) => readRecord(d.data())),
    );
    applyProgress(result.merged);
    await flushCommerce();
    await uploadRecords(records, result.to_upload, () => stopped);
    if (!stopped) report(null);
  }
  const stopRemote = onSnapshot(records, schedule, () =>
    report('Could not sync data. Check your connection and retry.'),
  );
  const stopLocal = useCommerceStore.subscribe((state, previous) => {
    if (
      state.records !== previous.records &&
      JSON.stringify(state.records) !== JSON.stringify(previous.records)
    )
      schedule();
  });
  schedule();
  return {
    retry: schedule,
    async stop() {
      stopped = true;
      clearTimeout(timer);
      stopRemote();
      stopLocal();
      await queue;
    },
  };
}
export async function deleteRemoteData(uid: string) {
  const database = getFirestore();
  const records = collection(database, 'users', uid, 'evade', 'state', 'records');
  const snapshot: FirebaseFirestoreTypes.QuerySnapshot = await getDocsFromServer(records);
  for (let offset = 0; offset < snapshot.docs.length; offset += 400) {
    const batch = writeBatch(database);
    for (const entry of snapshot.docs.slice(offset, offset + 400)) batch.delete(entry.ref);
    await batch.commit();
  }
  const batch = writeBatch(database);
  batch.delete(doc(database, 'users', uid, 'evade', 'state'));
  await batch.commit();
}

async function uploadRecords(
  records: FirebaseFirestoreTypes.CollectionReference,
  entries: SyncRecord[],
  stopped: () => boolean,
) {
  for (const entry of entries) {
    if (stopped()) return;
    const reference = doc(records, encodeURIComponent(entry.id));
    await runTransaction(getFirestore(), async (tx) => {
      const current = await tx.get(reference);
      const remote = current.exists() ? [readRecord(current.data())] : [];
      const winner = syncMerge([entry], remote).merged[0];
      if (winner && !stopped()) tx.set(reference, storedRecord(winner));
    });
  }
}
