# Sécurité

Les vidéos importées et les coordonnées calculées sont traitées dans le navigateur. Aucun serveur applicatif ne reçoit ces données. Seuls les fichiers statiques de l'application et les tutoriels publics sont téléchargés. Les vidéos de tutoriel publiées sont accessibles à tous : ne jamais les remplacer par des données confidentielles.

Le navigateur reçoit nécessairement le JavaScript et les modèles exécutés localement. Un dépôt privé ou une minification ne peut empêcher leur récupération. L'accès public au site ne constitue pas un contrôle d'accès aux ressources servies.

Le déploiement vérifie les empreintes des ressources MediaPipe, exécute les tests et applique une politique de contenu limitée à la même origine à toutes les pages. Les dépendances GitHub Actions et la branche Visage sont fixées à des commits précis. Pour actualiser ces composants, vérifier les nouvelles versions et mettre à jour explicitement leurs références et empreintes.

GitHub Pages ne permet pas de définir ici des en-têtes HTTP personnalisés. La politique CSP est fournie par balise meta ; elle ne permet pas notamment de définir `frame-ancestors`. Une protection HTTP complète nécessiterait un hébergement compatible.

Signaler les vulnérabilités via l'onglet Security du dépôt, option « Report a vulnerability ». Ne pas inclure de données patient dans les issues, captures, journaux ou fichiers du dépôt. Les licences tierces MediaPipe restent applicables.
