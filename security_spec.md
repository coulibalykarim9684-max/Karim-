# Spécification de sécurité Firestore — Clarté

## 1. Invariants de données (Master Source of Truth)
1. **Isolation stricte par utilisateur** : Toutes les collections sont des sous-collections de `/users/{userId}/`. Aucune donnée PII (email, téléphone, adresse) n'est stockée dans Firestore.
2. **Intégrité d'identité** : Chaque document possède un champ immuable `ownerId` égal à la fois à `{userId}` dans le chemin et à `request.auth.uid`.
3. **Vérification de l'e-mail** : Toutes les opérations d'écriture (et de lecture de données privées) exigent `request.auth != null && request.auth.token.email_verified == true`.
4. **Validation des identifiants** : Tous les paramètres de chemin (`userId`, `settingId`, `transactionId`, `budgetId`, `goalId`) respectent `isValidId(id)` (`size <= 128`, regex `^[a-zA-Z0-9_\-]+$`) sur `get`, `create`, `update`, `delete`.
5. **Contraintes strictes de clés** : Chaque création exige `hasAll(...)` et `hasOnly(...)` sans champs fantômes. Chaque mise à jour passe d'abord par `isValid[Entity]()` et restreint les champs modifiés avec `affectedKeys().hasOnly(...)`.
6. **Horodatages serveur** : `createdAt == request.time` à la création et immuable ensuite ; `updatedAt == request.time` à chaque création/mise à jour.
7. **Cohérence des dates et montants** : Les montants sont des nombres finis bornés (`> 0` et `<= 100000000`, ou `>= 0` pour `currentAmount` et `monthlyIncomeTarget`). Les chaînes `date` (`YYYY-MM-DD`) et `monthKey` (`YYYY-MM`) correspondent à leurs regex strictes et `monthKey == date[0:7]`.

## 2. Les 12 charges utiles malveillantes ("Dirty Dozen")
1. **Usurpation d'identité (`ownerId` forgé)** : Utilisateur A tente de créer `/users/A/transactions/t1` avec `ownerId: "B"` -> REFUSÉ.
2. **Accès inter-utilisateurs (`get`)** : Utilisateur A tente de lire `/users/B/transactions/t1` -> REFUSÉ.
3. **Liste non autorisée (`list`)** : Utilisateur A tente de lister `/users/B/transactions` -> REFUSÉ.
4. **E-mail non vérifié** : Utilisateur avec `email_verified: false` tente de créer un budget -> REFUSÉ.
5. **Champ fantôme ("Shadow Field")** : Création d'une opération incluant `isAdmin: true` -> REFUSÉ (`hasOnly`).
6. **Poison d'identifiant (ID > 128 caractères)** : Création à `/users/A/transactions/<150 chars>` -> REFUSÉ (`isValidId`).
7. **Montant négatif ou excessif** : Dépense avec `amount: -50` ou `amount: 999999999` -> REFUSÉ.
8. **Type invalide ("Value Poisoning")** : Mise à jour d'un budget avec `monthlyLimit: "500"` (chaîne au lieu de nombre) -> REFUSÉ (`isValidCategoryBudget`).
9. **Mutation d'un champ immuable** : Mise à jour tentant de changer `ownerId` ou `createdAt` -> REFUSÉ (`affectedKeys().hasOnly(...)` + immutabilité).
10. **Horodatage client falsifié** : Création avec `createdAt` différent de `request.time` -> REFUSÉ.
11. **Incohérence `monthKey` / `date`** : Opération avec `date: "2026-12-10"` et `monthKey: "2025-01"` -> REFUSÉ.
12. **Devise non autorisée** : Mise à jour des préférences avec `currency: "BTC"` -> REFUSÉ (`in ['EUR','USD','CHF','CAD','GBP','XOF']`).
