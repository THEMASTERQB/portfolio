// Mot de passe admin : au 1er clic sur « Espace admin », le site te donne un code à coller ici.
const ADMIN_HASH='';
// ===== TON CONTENU : modifie ce fichier (aucun niveau ni expérience inventé) =====
const SITE={prenom:'Quentin',nom:'Bignes',titre:'Étudiant en BTS SIO – Option SISR',
accroche:'Systèmes, réseaux, infrastructure : je construis, je dépanne, je documente.',
intro:"Étudiant en BTS SIO au lycée Marie-Curie, je m'intéresse à la protection des systèmes d'information, à l'installation de réseaux et d'infrastructures et à la gestion de serveurs. Je travaille en laboratoire sur la virtualisation (VMware, VirtualBox) et l'administration Linux / Windows Server.",
email:'bignes.quentin.sn@gmail.com',ville:'',cv:'docs/cv.pdf',photo:''};
// ===== RÉSEAUX : colle l'URL complète (https://…) dans url:'' ; vide = bouton masqué. Ajoute une ligne pour un autre réseau.
// icone = nom d'icône Lucide (linkedin, github, instagram, youtube, twitch, twitter, facebook, globe, gamepad-2, mail…) → https://lucide.dev/icons
const RESEAUX=[
{nom:'LinkedIn',icone:'linkedin',url:''},
{nom:'GitHub',icone:'github',url:''},
{nom:'Instagram',icone:'instagram',url:''},
{nom:'YouTube',icone:'youtube',url:''},
{nom:'Twitch',icone:'twitch',url:''},
{nom:'X / Twitter',icone:'twitter',url:''},
{nom:'Site perso',icone:'globe',url:''}];
const FORMATION=[
{date:'En cours',titre:'BTS Services Informatiques aux Organisations – option SISR',lieu:'Lycée Marie-Curie',desc:"Installation, configuration et administration de réseaux et de serveurs ; virtualisation et infrastructures cloud ; sécurité (sauvegarde, protection des données, surveillance réseau) ; diagnostic, dépannage et support aux utilisateurs ; outils de gestion de projet et documentation technique."},
{date:'',titre:'Baccalauréat professionnel Systèmes Numériques',lieu:'Lycée Saint-Pierre',desc:"Installation et maintenance de réseaux locaux et industriels ; configuration de serveurs, routeurs et switchs ; systèmes communicants, capteurs, actionneurs et systèmes embarqués ; diagnostic et dépannage ; outils de mesure, supervision et analyse réseau."}];
const INTERETS=['Développement de jeux vidéo (programmation)','Cinéma'];
const BENEVOLAT=['Banque alimentaire','Comité des fêtes de Ger','Pion de fer','Pic du jeu'];
const INFOS=['Permis B et véhiculé'];
const QUALITES=[];            // ex : ['Rigoureux','Curieux']
const LANGUES=[];             // ex : [{l:'Français',n:'Natif'}]
const CERTIFS=[];
// Entrées avec  modele:true  = modèles à compléter (non comptées). Retire modele:true une fois remplies.
// type : 'stage' | 'emploi' | 'alternance'   —   champs : entreprise, lieu, dates, poste, missions[], competences[], docs[]
const EXPERIENCES=[
{type:"stage",entreprise:"Boulanger",lieu:'',dates:"2024 – 2025 (stage de 3 mois)",poste:"Stagiaire",missions:["Recueillir les informations auprès du client, dresser un diagnostic, établir un délai et un devis", "Accompagner le client dans l'appropriation de l'outil et assurer le suivi de l'intervention (formation ou explication sur l'usage)", "Gérer le service après-vente : relation clientèle, commandes, facturation liées à la réparation", "Installer ou remettre en service des équipements électroniques ou électroménagers, neufs ou retournés SAV"],competences:["Diagnostic et devis", "Relation client", "Gestion du SAV", "Installation et mise en service"],docs:[]},
{type:"stage",entreprise:"Euroscan",lieu:'',dates:"2023 – 2024 (stage de 2 mois)",poste:"Stagiaire",missions:["Accueil et conseil des clients en magasin sur les composants informatiques (processeurs, cartes graphiques, mémoire RAM…)", "Rédaction de fiches techniques détaillées et suivi des interventions techniques", "Diagnostic des pannes matérielles, identification des pièces défectueuses et remplacement des composants", "Maintenance préventive des ordinateurs : nettoyage, mise à jour des pilotes, optimisation des performances"],competences:["Conseil client", "Fiches techniques", "Diagnostic de pannes matérielles", "Maintenance préventive"],docs:[]},
{type:"emploi",entreprise:"Boulanger",lieu:'',dates:"2024 – 2025 (CDD de 2 mois)",poste:"CDD",missions:["Recueillir les informations auprès du client, dresser un diagnostic, établir un délai et un devis", "Accompagner le client dans l'appropriation de l'outil et assurer le suivi de l'intervention (formation ou explication sur l'usage)", "Gérer le service après-vente : relation clientèle, commandes, facturation liées à la réparation", "Installer ou remettre en service des équipements électroniques ou électroménagers, neufs ou retournés SAV"],competences:["Diagnostic et devis", "Relation client", "Gestion du SAV", "Installation et mise en service"],docs:[]},
{type:'alternance',modele:true,entreprise:"Nom de l'entreprise",lieu:'Ville',dates:'MM/AAAA – MM/AAAA',poste:"Intitulé du poste 1",missions:['Mission 1 à compléter','Mission 2 à compléter'],competences:['Compétence à compléter'],docs:[]},
{type:'alternance',modele:true,entreprise:"Nom de l'entreprise",lieu:'Ville',dates:'MM/AAAA – MM/AAAA',poste:"Intitulé du poste 2",missions:['Mission 1 à compléter','Mission 2 à compléter'],competences:['Compétence à compléter'],docs:[]}
];
const CATS=['Administration système','Administration réseau','Cybersécurité','Virtualisation','Automatisation','Support informatique'];
const VIDE={contexte:'',problematique:'',objectifs:'',materiel:'',architecture:'',etapes:'',captures:'',commandes:'',difficultes:'',solutions:'',resultats:''};
const PROJECTS=[
{id:'ad-ds',titre:'Contrôleur de domaine Active Directory',date:'2026-11',cat:'Administration système',tech:['Windows Server 2025','Active Directory','Windows 11'],une:true,
 resume:'Domaine descartesbleu.org : serveur SRV-AD1 et poste client S126-P01.',s:{...VIDE},images:[],docs:[]},
{id:'fog',titre:'Déploiement d\'images avec FOG',date:'2026-11',cat:'Virtualisation',tech:['Debian','FOG Project','VMware'],une:true,
 resume:'VM Debian srv-fog : installation de FOG, capture d\'images, sysprep, multicast.',s:{...VIDE},images:[],docs:[]},
{id:'homelab',titre:'Home lab',date:'2026-09',cat:'Administration réseau',tech:['Cisco','Linux'],une:false,
 resume:'Plusieurs machines et un switch Cisco 48 ports sur un même réseau.',s:{...VIDE},images:[],docs:[]},
{id:'bentopdf',titre:"Déploiement de BentoPDF sur Ubuntu Server",date:'2026-07',cat:'Administration système',tech:['Ubuntu Server','Nginx','BIND9','Node.js','VirtualBox'],une:false,
 resume:"Déploiement complet de BentoPDF sur une VM Ubuntu Server (VirtualBox) pour SDIS65, sans Docker, avec Nginx, DNS BIND9, IP statique (netplan) et interface en français.",
 s:{...VIDE,materiel:"VM Ubuntu Server sous VirtualBox. Java 21, Node.js 20, Nginx, BIND9, netplan.",difficultes:"- Arrêts du build par manque de mémoire (OOM)\n- Boucles de redirection Nginx\n- IIS de l'hôte Windows qui interceptait le port 80\n- Accès réseau impossible depuis le poste hôte en mode NAT",solutions:"- Augmentation de la RAM de la VM\n- Correction de la configuration Nginx\n- Libération du port 80 côté Windows\n- Passage du réseau de la VM de NAT à Bridged"},images:[],docs:[]},
{id:'dns',titre:"Configuration DNS : Windows Server et BIND9",date:'2026-07',cat:'Administration réseau',tech:['DNS','Windows Server','BIND9'],une:false,
 resume:"Mise en place et dépannage de la résolution DNS sur Windows Server et sur Linux (BIND9).",
 s:{...VIDE,difficultes:"- Pare-feu bloquant le port 53\n- Enregistrements PTR en double\n- Conflits d'espace de noms de domaine",solutions:"- Ouverture du port 53 dans le pare-feu\n- Nettoyage des PTR en double\n- Utilisation du suffixe .local pour éviter les collisions avec le DNS public"},images:[],docs:[]},
{id:'support-hw',titre:"Support matériel et imprimantes (HP / Dell)",date:'2026-08',cat:'Support informatique',tech:['Dell','HP','BIOS/UEFI','Windows','Imprimantes Brother'],une:false,
 resume:"Diagnostic et dépannage sur postes HP et Dell, configuration BIOS et imprimantes en réseau.",
 s:{...VIDE,difficultes:"- Redémarrages aléatoires d'un PC Dell (surchauffe, alimentation, pilotes)\n- Démarrage USB avec Secure Boot et UEFI/Legacy\n- Pilote USB d'imprimante (code 28) et compteur de tambour Brother\n- Erreurs de mise à jour Windows (0xC1900101)",solutions:"- Diagnostics Dell et observateur d'événements Windows\n- Réglage du BIOS (Secure Boot, mode UEFI/Legacy, Wake on LAN, mode du contrôleur de stockage)\n- Réinstallation du pilote et remise à zéro du compteur de tambour"},images:[],docs:[]}];
const SKILLS={
'Systèmes':['Windows Server','Active Directory','GPO','PowerShell','Linux','Gestion des utilisateurs','Gestion des permissions'],
'Réseaux':['TCP/IP','DNS','DHCP','VLAN','Routage','Commutation','Wireshark','Packet Tracer'],
'Cybersécurité':['Gestion des droits','Sécurisation des comptes','Pare-feu','Gestion des vulnérabilités','Sauvegardes','Analyse des risques'],
'Virtualisation et outils':['VMware','VirtualBox','GLPI','Proxmox','Git','Docker']};
const ICONS={'Systèmes':'server','Réseaux':'network','Cybersécurité':'shield','Virtualisation et outils':'boxes'};
const SKILL_DESC={};          // ex : {'DNS':'Zones, enregistrements…'}
const SKILL_PROJ={'Active Directory':['ad-ds'],'Windows Server':['ad-ds'],'VMware':['fog'],'Linux':['fog']}; // liens compétence → ids projets
const BTS=[['B1','1.1','Gérer le patrimoine informatique'],['B1','1.2','Répondre aux incidents et aux demandes d\'assistance et d\'évolution'],['B1','1.3','Développer la présence en ligne de l\'organisation'],['B1','1.4','Travailler en mode projet'],['B1','1.5','Mettre à disposition des utilisateurs un service informatique'],['B1','1.6','Organiser son développement professionnel'],
['B2 SISR','2.1','Concevoir une solution d\'infrastructure réseau'],['B2 SISR','2.2','Installer, tester et déployer une solution d\'infrastructure réseau'],['B2 SISR','2.3','Exploiter, dépanner et superviser une solution d\'infrastructure réseau'],
['B3 Cyber','3.1','Protéger les données à caractère personnel'],['B3 Cyber','3.2','Préserver l\'identité numérique de l\'organisation'],['B3 Cyber','3.3','Sécuriser les équipements et les usages des utilisateurs'],['B3 Cyber','3.4','Garantir la disponibilité, l\'intégrité et la confidentialité des services et des données face aux cyberattaques'],['B3 Cyber','3.5','Assurer la cybersécurité d\'une solution d\'infrastructure réseau, système, d\'application']];
