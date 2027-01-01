// Accès serveur (clé de service, hors règles de sécurité) pour les imports automatiques (offres, menu, finances).
// Utilisé par les scripts d'import de `scripts/` seulement. Jamais importé par l'application.
// Ne lit que les offres, les `userPrefs`, les collections du Menu du foyer et le relevé chiffré des finances.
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

/** Données du Menu pour l'import hebdomadaire et le profil (scripts/menu-sync.mjs). */
export async function openMenu(projectId, hid) {
  const db = getFirestore(initializeApp({ projectId }))
  const [recipes, ideas, meals, settings] = await Promise.all(
    ['menuRecipes', 'menuIdeas', 'menuMeals', 'menuSettings'].map((c) => db.collection(c).where('hid', '==', hid).get()),
  )
  const docs = (snap) => snap.docs.map((d) => ({ ...d.data(), id: d.id }))
  return {
    recipes: docs(recipes),
    ideas: docs(ideas),
    meals: docs(meals),
    exclude: settings.docs.flatMap((d) => d.data().exclude ?? []),
    async apply({ add, expire, complete }) {
      const batch = db.batch()
      const now = FieldValue.serverTimestamp()
      for (const { id, ...idea } of add) {
        batch.create(db.collection('menuIdeas').doc(id), { ...idea, hid, ownerId: null, visibility: 'household', createdAt: now, updatedAt: now })
      }
      for (const id of expire) batch.update(db.collection('menuIdeas').doc(id), { status: 'expired', updatedAt: now })
      for (const { id, ingredients } of complete) batch.update(db.collection('menuRecipes').doc(id), { ingredients, updatedAt: now })
      await batch.commit()
    },
  }
}

/** Relevé chiffré de « Mes finances » : écrit au nom de la personne « antoine » du foyer, sans le déchiffrer. */
export async function openFinances(projectId, hid) {
  const db = getFirestore(initializeApp({ projectId }))
  const foyer = (await db.collection('households').doc(hid).get()).data() ?? {}
  const uid = Object.entries(foyer.people ?? {}).find(
    ([id, v]) => foyer.members?.[id] === 'member' && String(v).trim().toLowerCase() === 'antoine',
  )?.[0]
  if (!uid) throw new Error('Personne introuvable dans le foyer.')
  const ref = db.collection('financeDocs').doc(`${uid}_releve`)
  return {
    /** Renvoie faux si une enveloppe au moins aussi récente est déjà là. */
    deposer: (enveloppe) =>
      db.runTransaction(async (tx) => {
        const actuelle = (await tx.get(ref)).data()?.enveloppe?.envoye
        if (actuelle && actuelle >= enveloppe.envoye) return false
        tx.set(ref, { hid, ownerId: uid, visibility: 'private', enveloppe, updatedAt: FieldValue.serverTimestamp() })
        return true
      }),
  }
}
