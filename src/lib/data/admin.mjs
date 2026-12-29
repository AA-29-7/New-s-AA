// Accès serveur (clé de service, hors règles de sécurité) pour l'import automatique des offres.
// Utilisé par scripts/import-offers.mjs seulement. Jamais importé par l'application.
// Ne lit que `tripOffers` et les `userPrefs` du foyer.
import { initializeApp } from 'firebase-admin/app'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'

export async function openOffers(projectId, hid) {
  const db = getFirestore(initializeApp({ projectId }))
  const [offers, prefs] = await Promise.all(['tripOffers', 'userPrefs'].map((c) => db.collection(c).where('hid', '==', hid).get()))
  const ids = (field) => prefs.docs.flatMap((d) => d.data()[field] ?? [])
  return {
    existing: offers.docs.map((d) => ({ ...d.data(), id: d.id })),
    /** Offres enregistrées et écartées, par l'une ou l'autre des deux personnes. */
    prefs: { saved: ids('saved'), dismissed: ids('dismissed') },
    async apply({ add, remove, hide }) {
      const batch = db.batch()
      const now = FieldValue.serverTimestamp()
      for (const offer of add) {
        batch.create(db.collection('tripOffers').doc(String(offer.n)), { ...offer, hid, ownerId: null, visibility: 'household', createdAt: now, updatedAt: now })
      }
      for (const id of remove) batch.delete(db.collection('tripOffers').doc(id))
      for (const id of hide) batch.update(db.collection('tripOffers').doc(id), { hidden: true, updatedAt: now })
      await batch.commit()
    },
  }
}
