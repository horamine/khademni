# Mettre Khademni en ligne

Le site tourne sur un serveur loué chez Hetzner, 24 h/24, même quand ton PC est éteint.

```
Navigateur ──HTTPS──► Caddy (80/443) ──► frontend (nginx) ──► /api et /ws ──► gateway ──► services ──► PostgreSQL
                     certificat auto      tout le reste est fermé au public
```

## Ce qu'il te faut

- Un nom de domaine (ex. `khademni.tn` ou `khademni.com`), acheté chez un registrar.
- Un compte Hetzner Cloud (carte bancaire), serveur x86 **2 vCPU / 4 Go** sous **Ubuntu 24.04** (quelques euros par mois).

## 1. Créer ta clé SSH (une fois, sur ton PC)

Dans PowerShell :

```
ssh-keygen -t ed25519
```

Appuie sur Entrée à chaque question. Puis affiche la clé publique et copie toute la ligne :

```
type $env:USERPROFILE\.ssh\id_ed25519.pub
```

## 2. Créer le serveur chez Hetzner

1. Sur console.hetzner.com, crée un projet « Khademni », puis **Add server**.
2. Emplacement : Allemagne ou Finlande. Image : **Ubuntu 24.04**.
3. Type : **Shared vCPU, x86, 2 vCPU, 4 Go** (le moins cher avec 4 Go).
4. **SSH keys** : colle la ligne copiée à l'étape 1.
5. **Create & Buy now**, puis note l'adresse IPv4 du serveur.

## 3. Brancher le domaine

Chez ton registrar, dans la zone DNS du domaine, crée deux enregistrements **A** :

| Nom | Type | Valeur |
|---|---|---|
| `@` | A | l'IPv4 du serveur |
| `www` | A | l'IPv4 du serveur |

La prise en compte prend de quelques minutes à quelques heures.

## 4. Installer Khademni

Dans PowerShell (remplace l'IP) :

```
ssh root@12.34.56.78
```

Puis, sur le serveur :

```
curl -fsSL https://raw.githubusercontent.com/horamine/khademni/main/deploy/installer.sh | bash
```

Le script demande ton domaine et l'e-mail admin, génère tous les mots de passe et secrets,
puis construit et démarre tout (10 à 20 minutes la première fois). **Note le mot de passe admin
qu'il affiche.** Les secrets restent dans `/opt/khademni/.env` sur le serveur, jamais sur GitHub.

Ouvre ensuite `https://ton-domaine` : le certificat HTTPS arrive tout seul en 1 à 2 minutes.

## Mettre à jour le site après un merge

```
ssh root@12.34.56.78 /opt/khademni/deploy/mettre-a-jour.sh
```

## En cas de souci

```
cd /opt/khademni
docker compose -f docker-compose.yml -f docker-compose.prod.yml ps        # état des services
docker compose -f docker-compose.yml -f docker-compose.prod.yml logs -f caddy user-service   # journaux
```

- **Le site ne s'ouvre pas en HTTPS** : le domaine ne pointe pas encore vers le serveur (étape 3), attends puis
  relance `docker compose ... restart caddy`.
- **Un service redémarre en boucle** : regarde ses journaux ; souvent un manque de mémoire pendant la compilation,
  relance le script de mise à jour.

## Sécurité en place

- Seuls les ports 22 (SSH), 80 et 443 sont ouverts (pare-feu `ufw`). PostgreSQL, les services et la gateway
  ne sont pas joignables depuis Internet.
- Mot de passe admin, mot de passe de la base et secret JWT générés au hasard sur le serveur
  (les valeurs du dépôt ne servent qu'en local).
- Swagger désactivé en ligne.
- Connexion au serveur par clé SSH uniquement.

À prévoir ensuite : sauvegardes de la base (option *Backups* de Hetzner ou `pg_dump` régulier),
et ne pas activer les données de démo en ligne.
