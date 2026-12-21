/**
 * The Firestore functions the app uses, from one place. Normally these are
 * firebase/firestore's own. In the "Take the tour" preview (./demo/mode.ts)
 * they are the in-memory stand-ins from ./demo/demoFirestore.js, so a visitor
 * without an account can use every screen with sample data and nothing
 * reaches the real database.
 */
import {
  addDoc as realAddDoc, arrayRemove as realArrayRemove, arrayUnion as realArrayUnion, collection as realCollection,
  deleteDoc as realDeleteDoc, doc as realDoc, getDoc as realGetDoc, getDocs as realGetDocs, increment as realIncrement,
  limit as realLimit, onSnapshot as realOnSnapshot, orderBy as realOrderBy, query as realQuery,
  serverTimestamp as realServerTimestamp, setDoc as realSetDoc, updateDoc as realUpdateDoc, where as realWhere,
  writeBatch as realWriteBatch,
} from 'firebase/firestore'
import * as demo from './demo/demoFirestore'
import { isDemo } from './demo/mode'

export type { DocumentData, DocumentSnapshot, QueryDocumentSnapshot } from 'firebase/firestore'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const pick = <F extends (...args: any[]) => any>(real: F, name: keyof typeof demo): F =>
  ((...args: Parameters<F>) => (isDemo() ? (demo[name] as F) : real)(...args)) as F

export const addDoc = pick(realAddDoc, 'addDoc')
export const arrayRemove = pick(realArrayRemove, 'arrayRemove')
export const arrayUnion = pick(realArrayUnion, 'arrayUnion')
export const collection = pick(realCollection, 'collection')
export const deleteDoc = pick(realDeleteDoc, 'deleteDoc')
export const doc = pick(realDoc, 'doc')
export const getDoc = pick(realGetDoc, 'getDoc')
export const getDocs = pick(realGetDocs, 'getDocs')
export const increment = pick(realIncrement, 'increment')
export const limit = pick(realLimit, 'limit')
export const onSnapshot = pick(realOnSnapshot, 'onSnapshot')
export const orderBy = pick(realOrderBy, 'orderBy')
export const query = pick(realQuery, 'query')
export const serverTimestamp = pick(realServerTimestamp, 'serverTimestamp')
export const setDoc = pick(realSetDoc, 'setDoc')
export const updateDoc = pick(realUpdateDoc, 'updateDoc')
export const where = pick(realWhere, 'where')
export const writeBatch = pick(realWriteBatch, 'writeBatch')
