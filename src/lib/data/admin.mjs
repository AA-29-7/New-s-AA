// Accès serveur (clé de service, hors règles de sécurité) pour l'import automatique des offres.
// Utilisé par scripts/import-offers.mjs seulement. Jamais importé par l'application.
// Ne lit que `tripOffers` et les `userPrefs` du foyer.
import { initializeApp } from 'firebase-admin/app'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'

export async function openOffers(projectId, hid) {
  const db = getFirestore(initializeApp({ projectId }))
  const [offers, prefs] = await Promise.all(['tripOffers', 'userPrefs'].map((c) => db.collection(c).where('hid', '==', hid).get()))
  return {
    existing: offers.docs.map((d) => ({ ...d.data(), id: d.id })),
    /** Offres enregistrées ou écartées par l'une des deux personnes. */
    kept: prefs.docs.flatMap((d) => [...(d.data().saved ?? []), ...(d.data().dismissed ?? [])]),
    async apply({ add, remove }) {
      const batch = db.batch()
      const now = FieldValue.serverTimestamp()
      for (const offer of add) {
        batch.create(db.collection('tripOffers').doc(String(offer.n)), { ...offer, hid, ownerId: null, visibility: 'household', createdAt: now, updatedAt: now })
      }
      for (const id of remove) batch.delete(db.collection('tripOffers').doc(id))
      await batch.commit()
    },
  }
}
