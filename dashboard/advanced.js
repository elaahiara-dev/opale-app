'use strict';
/* Opale v1.2 — écrans de réglage avancés : tickets, rôles interactifs, niveaux & XP.
   v1.3 : accueil, AutoMod, vérification, anti-raid, anti-nuke et journaux.
   Chargé avant app.js ; utilise ses fonctions globales au moment de l'affichage (esc, field, state, api, toast, emojiHtml…). */
const ADV_TICKET_PANEL='Besoin d’aide ? Ouvre un ticket privé avec l’équipe.';
const ADV_TICKET_MESSAGE='Bonjour {user}, explique ta demande : l’équipe te répond ici.';
const ADV_LEVEL_MESSAGE='Bravo {user} ! Niveau {level} atteint.';
const advRoleName=id=>id?(state.roles.find(r=>r.id===id)?.name||''):'';
const ADV_BIRTHDAY={message:'🎂 Joyeux anniversaire {user} ! {age}',dmMessage:'Toute l’équipe de {server} te souhaite un joyeux anniversaire ! 🎉',panelText:'Enregistre ton anniversaire pour que le serveur te le souhaite ! 🎂 L’année est facultative.'};
const ADV_INVITE={joinMessage:'📥 {member} a rejoint le serveur, invité par **{inviter.name}** qui a maintenant **{invites}** invitations.',vanityMessage:'📥 {member} a rejoint le serveur avec le lien personnalisé.',unknownMessage:'📥 {member} a rejoint le serveur.',leaveMessage:'📤 **{member.name}** a quitté le serveur. Invité par **{inviter.name}**, qui a maintenant **{invites}** invitations.',leaveUnknownMessage:'📤 **{member.name}** a quitté le serveur.'};
const ADV={
 tickets:{sections:[
  {id:'panel',title:'Panneau d’ouverture',help:'Le message publié dans ton serveur, avec un bouton ou une ligne de menu par type de ticket.',fields:[
   ['enabled','Activer le système de tickets','toggle'],['channel','Salon du panneau','channel'],['panelTitle','Titre du panneau (optionnel)','text'],['panelText','Texte du panneau','textarea',ADV_TICKET_PANEL],['panelColor','Couleur du panneau','color','#aabfa8'],['panelStyle','Présentation','choice',[['buttons','Boutons'],['menu','Menu déroulant']]]]},
  {id:'types',title:'Types de tickets',help:'Un type par besoin : support, signalement, partenariat… Chacun a sa catégorie Discord, son équipe et ses questions.',list:{key:'types',max:10,add:'un type de ticket',name:r=>r.label||'Nouveau type',fields:[
   ['label','Nom affiché sur le bouton','text','Ouvrir un ticket'],['emoji','Émoji (optionnel)','emoji'],['description','Description courte, affichée dans le menu déroulant (optionnel)','text'],['category','Catégorie Discord où créer les tickets','category'],['staff','Rôles de l’équipe (5 au maximum)','roles'],
   ['message','Message d’ouverture','textarea',ADV_TICKET_MESSAGE,'Variables : {user} {server} {type} {number}.'],
   ['questions','Questions posées avant l’ouverture (optionnel)','textarea','','Une question par ligne, 5 au maximum, 45 caractères chacune. Les réponses s’affichent en haut du ticket.']]}},
  {id:'open',title:'Ouverture',fields:[['naming','Nom des salons','choice',[['number','ticket-0042 (numéro)'],['user','ticket-pseudo']]],['maxOpen','Tickets ouverts en même temps par membre (1 à 5)','number',1],['requiredRole','Rôle requis pour ouvrir un ticket (optionnel)','role'],['blockedRole','Rôle interdit de tickets (optionnel)','role'],['mentionStaff','Mentionner l’équipe à l’ouverture','toggle',true]]},
  {id:'staff',title:'Outils de l’équipe',fields:[['claim','Bouton « Prendre en charge »','toggle',true],['priority','Menu de priorité, de basse à urgente','toggle',true],['closeReason','Demander un motif à la fermeture','toggle',false]]},
  {id:'close',title:'Fermeture',fields:[['archive','Archiver à la fermeture au lieu de supprimer le salon','toggle',false],['transcriptChannel','Salon privé des transcriptions (optionnel)','channel','','À chaque fermeture, Opale y envoie un résumé et toute la conversation en fichier HTML. Le salon doit être invisible pour @everyone.'],['transcriptDM','Envoyer la transcription au membre en message privé','toggle',false],['rating','Demander une note de satisfaction, de 1 à 5 étoiles','toggle',false]]},
  {id:'idle',title:'Tickets inactifs',fields:[['remindHours','Rappel après … heures sans message (0 = jamais)','number',0],['closeHours','Fermeture automatique … heures après le rappel (0 = jamais)','number',0,'Sans rappel, la fermeture a lieu après ce délai sans message. 720 heures au maximum.']]}
 ]},
 roles:{sections:[
  {id:'main',fields:[['enabled','Activer les rôles interactifs','toggle']]},
  {id:'panels',title:'Panneaux de rôles',help:'Chaque panneau est un message publié dans un salon. Après un changement, enregistre : les panneaux déjà publiés se mettent à jour tout seuls.',list:{key:'panels',max:10,add:'un panneau',name:r=>r.name||'Nouveau panneau',extra:'rolepanel',fields:[
   ['name','Nom du panneau (visible par toi seulement)','text'],['channel','Salon','channel'],['title','Titre (optionnel)','text'],['message','Texte du panneau','textarea','Choisis les rôles qui te correspondent.'],['color','Couleur','color','#aabfa8'],
   ['type','Présentation','choice',[['buttons','Boutons'],['menu','Menu déroulant'],['reactions','Réactions']],'Réactions : les membres cliquent sur un émoji sous le message (20 rôles au maximum). Si tu changes de présentation, republie le panneau.'],
   ['mode','Fonctionnement','choice',[['toggle','Libre'],['unique','Choix unique'],['add','Ajout seul']],'Libre : chaque clic ajoute ou retire le rôle. Choix unique : un seul rôle du panneau à la fois. Ajout seul : le rôle ne peut pas être retiré, pratique pour valider un règlement.'],
   ['max','Nombre maximum de rôles par membre (0 = sans limite)','number',0],['required','Rôle requis pour utiliser le panneau (optionnel)','role']],
   list:{key:'items',title:'Rôles du panneau',max:25,add:'un rôle',name:r=>r.button||advRoleName(r.role)||'Nouveau rôle',fields:[
    ['role','Rôle','role'],['emoji','Émoji (obligatoire en mode réactions)','emoji'],['button','Texte du bouton ou de l’option','text'],['description','Description (menu déroulant et réactions, optionnel)','text'],['style','Couleur du bouton','choice',[['1','Bleu'],['2','Gris'],['3','Vert'],['4','Rouge']]]]}}}
 ]},
 levels:{sections:[
  {id:'text',title:'XP par message',fields:[['enabled','Activer les niveaux','toggle'],['xpMin','XP minimum par message (1 à 100)','number',10],['xpMax','XP maximum par message (1 à 100)','number',10,'Opale tire un nombre au hasard entre les deux. Mets la même valeur pour un gain fixe.'],['cooldown','Délai entre deux gains (10 à 3600 secondes)','number',60]]},
  {id:'voice',title:'XP vocal',fields:[['voice','Donner de l’XP en salon vocal','toggle',false],['voiceXp','XP par minute en vocal (1 à 100)','number',5],['voiceAlone','Compter aussi un membre seul dans son salon','toggle',false],['voiceMuted','Compter aussi les membres qui ont coupé le son du salon','toggle',false,'Le salon AFK ne rapporte jamais d’XP. Écrit et vocal partagent le même délai : un seul gain à la fois.']]},
  {id:'boost',title:'Multiplicateurs',fields:[['eventBoost','Multiplicateur d’événement pour tout le serveur (100 à 500 %)','number',100,'100 % = normal, 200 % = XP doublé. Pense à le remettre à 100 après l’événement.']],list:{key:'boosts',title:'Rôles bonus',max:10,add:'un rôle bonus',name:r=>(advRoleName(r.role)||'Rôle bonus')+(r.percent?' · '+r.percent+' %':''),fields:[['role','Rôle','role'],['percent','XP gagné (101 à 500 %)','number',150]]}},
  {id:'skip',title:'Sans XP',fields:[['noXpChannels','Salons et catégories sans XP','channels'],['noXpRoles','Rôles qui ne gagnent pas d’XP','roles']]},
  {id:'up',title:'Passage de niveau',fields:[['announce','Annonce','choice',[['channel','Dans un salon dédié'],['same','Dans le salon où le membre écrit'],['dm','En message privé'],['off','Aucune annonce']]],['channel','Salon des annonces de niveau','channel'],['ping','Notifier le membre avec une mention','toggle',false],['levelMessage','Message de niveau','textarea',ADV_LEVEL_MESSAGE,'Variables : {user} {username} {level} {xp} {server} {role} (rôles gagnés).'],['levelMode','Présentation des passages de niveau et de /niveau','cardmode'],['levelCard','Carte de niveau','card','levelup']]},
  {id:'rewards',title:'Récompenses',fields:[['stack','Cumuler les rôles gagnés (sinon seul le palier le plus haut est gardé)','toggle',true]],list:{key:'rewards',title:'Paliers',max:25,add:'un palier',name:r=>'Niveau '+(r.level||'?')+(advRoleName(r.role)?' → '+advRoleName(r.role):''),fields:[['level','Niveau à atteindre (1 à 1000)','number',5],['role','Rôle offert','role']]}}
 ]}
};
/* ---------- v1.3 : sécurité, journaux et accueil ---------- */
const ADV_ACTIONS=[['Supprimer le message','Supprimer le message'],['Avertir','Supprimer et avertir'],['Timeout','Supprimer et exclure temporairement'],['Expulser','Supprimer et expulser'],['Bannir','Supprimer et bannir']];
const ADV_FILTER_ACTION=k=>[k+'Action','Action pour ce filtre','choice',[['','Action par défaut'],...ADV_ACTIONS]];
const ADV_LADDER={Timeout:'exclusion temporaire',Expulser:'expulsion',Bannir:'bannissement'};
const ADV_LOG=(key,label,on)=>[[key,label,'toggle',on],[key+'Channel','Salon de cette catégorie (optionnel)','channel']];
Object.assign(ADV,{
 welcome:{sections:[
  {id:'join',title:'Message de bienvenue',fields:[['enabled','Activer le message de bienvenue','toggle'],['channel','Salon de bienvenue','channel'],['mode','Présentation','cardmode'],['message','Message de bienvenue','textarea','Bienvenue {user} sur {server} !','Variables : {user} (mention), {username}, {server}, {count} (nombre de membres).'],['style','Forme du message','choice',[['text','Texte simple'],['embed','Encadré coloré']]],['embedTitle','Titre de l’encadré (optionnel)','text'],['embedColor','Couleur de l’encadré','color','#aabfa8'],['ping','Notifier le membre avec une mention','toggle',true],['deleteMinutes','Supprimer le message après … minutes (0 = jamais)','number',0,'1440 minutes (24 heures) au maximum.'],['card','Carte de bienvenue','card','welcome']]},
  {id:'dm',title:'Message privé de bienvenue',help:'Envoyé en privé à chaque nouveau membre. S’il a fermé ses messages privés, rien ne se passe.',fields:[['dmEnabled','Envoyer un message privé de bienvenue','toggle',false],['dmMessage','Message privé','textarea','Bienvenue sur {server} ! Prends un moment pour lire le règlement.']]},
  {id:'roles',title:'Rôles automatiques',fields:[['autoroles','Rôles donnés aux nouveaux membres (5 au maximum)','roles'],['waitScreening','Attendre que le membre ait accepté les règles Discord','toggle',false,'À activer si ton serveur utilise le « Filtrage des membres » de Discord : les rôles sont donnés une fois les règles acceptées.'],['botRoles','Rôles donnés aux bots (5 au maximum)','roles']]},
  {id:'leave',title:'Message de départ',fields:[['leaveEnabled','Activer le message de départ','toggle'],['leaveChannel','Salon de départ','channel'],['leaveMode','Présentation','cardmode'],['leaveMessage','Message de départ','textarea','À bientôt {username} !'],['leaveCard','Carte de départ','card','leave']]},
  {id:'boost',title:'Boosts du serveur',fields:[['boostEnabled','Remercier les membres qui boostent le serveur','toggle',false],['boostChannel','Salon des remerciements','channel'],['boostMessage','Message de remerciement','textarea','Merci {user} pour le boost du serveur ! 💜']]}
 ]},
 automod:{sections:[
  {id:'main',fields:[['enabled','Activer la modération automatique','toggle'],['action','Action par défaut','choice',ADV_ACTIONS],['timeoutMinutes','Durée de l’exclusion temporaire (minutes)','number',10,'De 1 minute à 28 jours (40 320 minutes).'],['notice','Prévenir le membre dans le salon','toggle',false,'Un court message explique pourquoi son message a été retiré, puis s’efface au bout de 8 secondes.'],['logChannel','Salon du journal AutoMod','channel','','Dans un salon invisible pour @everyone, Opale recopie aussi le message retiré.']]},
  {id:'words',title:'Mots interdits',fields:[['words','Mots ou expressions interdits (un par ligne)','textarea'],['wordMode','Détection','choice',[['contains','Partout, même à l’intérieur d’un mot'],['word','Mot entier seulement']],'Mot entier : « bête » ne bloque pas « embêter ». L’étoile remplace n’importe quelles lettres : « idiot* » bloque aussi « idiote » et « idiots ». Majuscules et accents sont ignorés.'],ADV_FILTER_ACTION('words'),['allowedWords','Mots autorisés malgré tout (un par ligne)','textarea','','Pour éviter les faux positifs : « contenu » ne sera pas bloqué à cause de « con ». Les déguisements (« c0n », « c.o.n », « cooon ») sont reconnus automatiquement.'],['checkEdits','Vérifier aussi les messages modifiés','toggle',false],['checkNames','Vérifier les pseudos et surnoms (remplacés par « Pseudo à changer »)','toggle',false]]},
  {id:'links',title:'Liens et invitations',fields:[['links','Bloquer les liens','toggle'],['allowedDomains','Sites autorisés (un par ligne)','textarea','','Exemple : youtube.com ou tenor.com. Les sous-domaines sont acceptés aussi.'],ADV_FILTER_ACTION('links'),['invites','Bloquer les invitations Discord','toggle'],ADV_FILTER_ACTION('invites')]},
  {id:'flood',title:'Spam et répétitions',fields:[['spam','Bloquer le spam','toggle'],['spamCount','Nombre de messages (3 à 20)','number',6],['spamWindow','… envoyés en combien de secondes (3 à 60)','number',8],ADV_FILTER_ACTION('spam'),['repeat','Bloquer les messages répétés','toggle'],['repeatCount','Nombre de messages identiques (2 à 10)','number',3],['repeatWindow','… envoyés en combien de secondes (5 à 120)','number',30],ADV_FILTER_ACTION('repeat')]},
  {id:'style',title:'Mentions, majuscules et émojis',fields:[['mentions','Limiter les mentions','toggle'],['mentionMax','Mentions autorisées par message (1 à 50)','number',6],ADV_FILTER_ACTION('mentions'),['caps','Limiter les majuscules','toggle'],['capsPercent','Part de majuscules qui déclenche le filtre (50 à 100 %)','number',70],['capsMin','Nombre de lettres à partir duquel le filtre s’applique (5 à 500)','number',15],ADV_FILTER_ACTION('caps'),['emojis','Limiter les émojis','toggle'],['emojiMax','Émojis autorisés par message (1 à 100)','number',12],ADV_FILTER_ACTION('emojis')]},
  {id:'safety',title:'Arnaques, fichiers et pavés',fields:[['scam','Bloquer les liens d’arnaque','toggle',false,'Faux sites Discord ou Steam (« dlscord-nitro.gift »), messages « Nitro gratuit » avec un lien, et les sites que tu ajoutes ci-dessous.'],['scamDomains','Autres sites à bloquer (un par ligne)','textarea'],ADV_FILTER_ACTION('scam'),['files','Bloquer certains types de fichiers','toggle',false],['blockedFiles','Extensions bloquées (une par ligne)','textarea','exe\nscr\nbat\ncmd\ncom\nmsi\nvbs\nvbe\njs\njse\nwsf\nps1\njar\napk\ndll\nlnk\nhta\nreg\niso\nimg\npif\ncpl'],ADV_FILTER_ACTION('files'),['lines','Bloquer les pavés','toggle',false],['maxLines','Lignes au maximum (5 à 200)','number',25],['maxChars','Caractères au maximum (200 à 4 000)','number',2000],ADV_FILTER_ACTION('lines')]},
  {id:'native',title:'Protections natives de Discord',help:'Discord bloque lui-même ces messages avant leur envoi, même si Opale est hors ligne. Opale crée ses propres règles (« Opale · … ») et ne touche jamais à celles de ton équipe. Il faut la permission « Gérer le serveur ».',fields:[['nativeSpam','Spam détecté par Discord','toggle',false],['nativeMentions','Mentions en masse, avec la protection anti-raid de mentions de Discord','toggle',false],['nativeMentionLimit','Mentions au maximum par message (3 à 50)','number',10],['nativeProfanity','Insultes (liste de Discord)','toggle',false],['nativeSexual','Contenu sexuel (liste de Discord)','toggle',false],['nativeSlurs','Propos haineux (liste de Discord)','toggle',false],['nativeWords','Bloquer aussi les mots interdits ci-dessus directement chez Discord','toggle',false]]},
  {id:'exempt',title:'Exemptions',help:'Les membres qui peuvent gérer les messages ne sont jamais filtrés.',fields:[['exemptChannels','Salons et catégories exemptés','channels'],['exemptRoles','Rôles exemptés','roles']]},
  {id:'ladder',title:'Sanctions par paliers',help:'Quand un membre cumule des avertissements, donnés par l’AutoMod ou par l’équipe avec <code>/avertir</code>, Opale applique seule la sanction prévue.',fields:[['countRemovals','Compter aussi les messages retirés par l’AutoMod (pas seulement les avertissements)','toggle',false],['notifyLadder','Prévenir le membre en privé : nombre d’infractions et prochaine sanction','toggle',true],['ladderDays','Compter les avertissements des … derniers jours (1 à 365)','number',30]],list:{key:'ladder',title:'Paliers',max:5,add:'un palier',name:r=>(r.warns||'?')+' avertissements → '+(ADV_LADDER[r.action]||'exclusion temporaire'),fields:[['warns','Nombre d’avertissements (2 à 50)','number',3],['action','Sanction','choice',[['Timeout','Exclusion temporaire'],['Expulser','Expulsion'],['Bannir','Bannissement']]],['minutes','Durée de l’exclusion temporaire (minutes)','number',60]]}}
 ]},
 verification:{sections:[
  {id:'main',fields:[['enabled','Activer la vérification','toggle'],['mode','Méthode','choice',[['button','Bouton à cliquer'],['captcha','Code à recopier depuis une image'],['command','Commande !verifier (ancienne méthode)']],'Bouton : un clic sous le règlement. Code : le membre recopie 6 caractères affichés sur une image, ce qui arrête les comptes automatisés.'],['channel','Salon du règlement','channel'],['role','Rôle donné après vérification','role'],['removeRole','Rôle retiré après vérification (optionnel)','role','','Pratique si tes nouveaux membres reçoivent d’abord un rôle « Non vérifié ».']]},
  {id:'panel',title:'Panneau du règlement',fields:[['title','Titre du panneau (optionnel)','text'],['rules','Règlement','textarea','Respecte les autres membres.'],['color','Couleur du panneau','color','#aabfa8'],['buttonLabel','Texte du bouton','text','Je valide le règlement']]},
  {id:'guard',title:'Garde-fous',fields:[['minAccountDays','Âge minimum du compte Discord, en jours (0 = aucun)','number',0],['kickMinutes','Expulser les membres non vérifiés après … minutes (0 = jamais)','number',0,'Jusqu’à 10 080 minutes (7 jours). Le membre est prévenu en message privé et peut revenir quand il veut.']]}
 ]},
 antiraid:{sections:[
  {id:'main',fields:[['enabled','Activer la protection anti-raid','toggle'],['staffChannel','Salon privé de l’équipe','channel','','Les alertes arrivent ici. Le salon doit être invisible pour @everyone.']]},
  {id:'raid',title:'Mode raid',help:'Quand trop de comptes arrivent en même temps, Opale passe en mode raid : elle prévient l’équipe et applique l’action choisie aux comptes de la vague, puis à ceux qui arrivent tant que le mode dure.',fields:[['threshold','Nombre d’arrivées qui déclenche le mode raid (3 à 100)','number',8],['window','… en combien de secondes (10 à 120)','number',30],['action','Action sur les comptes arrivés pendant le raid','choice',[['alert','Alerter seulement'],['timeout','Exclure 24 heures'],['kick','Expulser'],['ban','Bannir']]],['minutes','Durée du mode raid (5 à 1440 minutes)','number',15],['pauseInvites','Mettre les invitations en pause pendant le raid','toggle',false],['lockdown','Verrouiller les salons pendant le raid','toggle',false,'@everyone ne peut plus écrire ni créer de fil ; tout est rendu comme avant à la fin du raid.'],['lockChannels','Salons à verrouiller (vide = tous ceux où @everyone peut écrire)','channels'],['raiseVerification','Passer la vérification Discord du serveur au plus haut pendant le raid','toggle',false,'Les nouveaux membres doivent avoir un numéro de téléphone vérifié. Le niveau d’avant est rétabli à la fin.']]},
  {id:'flood',title:'Raid par messages',help:'Plusieurs nouveaux membres qui envoient le même message en peu de temps : Opale efface leurs messages et passe en mode raid.',fields:[['messageRaid','Détecter les raids par messages','toggle',false],['messageRaidCount','Nombre de membres différents (3 à 20)','number',4],['messageRaidWindow','… en combien de secondes (5 à 120)','number',15],['newMemberHours','Seulement les membres arrivés depuis moins de … heures','number',24]]},
  {id:'gate',title:'Filtre d’arrivée',help:'S’applique en permanence, même hors raid.',fields:[['minAccountDays','Âge minimum du compte Discord, en jours (0 = pas de filtre)','number',0],['gateAction','Si le compte est trop récent','choice',[['alert','Alerter l’équipe'],['kick','Expulser, avec un message privé d’explication'],['role','Mettre en quarantaine (rôle ci-dessous)']]],['quarantineRole','Rôle de quarantaine','role','','Un rôle qui ne donne accès à rien, le temps que l’équipe regarde.']]}
 ]},
 antinuke:{sections:[
  {id:'main',fields:[['enabled','Activer l’anti-nuke','toggle'],['staffChannel','Salon privé de l’équipe','channel'],['threshold','Nombre d’actions qui déclenche la protection (2 à 20)','number',3],['window','… en combien de secondes (10 à 120)','number',30],['action','Réponse d’Opale','choice',[['alert','Alerter seulement'],['strip','Retirer tous les rôles de l’auteur'],['kick','Expulser l’auteur'],['ban','Bannir l’auteur']],'Le propriétaire du serveur et Opale ne sont jamais visés. Place le rôle d’Opale tout en haut de la liste des rôles pour qu’elle puisse agir.']]},
  {id:'watch',title:'Actions surveillées',fields:[['channels','Suppressions de salons','toggle',true],['roles','Suppressions de rôles','toggle',true],['bans','Bannissements en série','toggle',false],['kicks','Expulsions en série','toggle',false,'Pendant un raid, un modérateur bannit ou expulse vite plusieurs comptes : ajoute ton équipe aux rôles de confiance ci-dessous avant d’activer ces deux options.'],['webhooks','Créations de webhooks en série','toggle',false],['creates','Créations de salons ou de rôles en série','toggle',false],['perms','Droits sensibles donnés (administrateur, bannir, gérer les rôles…) : annulés aussitôt','toggle',false,'Quand quelqu’un qui n’est pas de confiance donne un droit sensible à un rôle, ou un rôle sensible à un membre, Opale annule le changement et le compte comme une action suspecte.'],['bots','Prévenir l’équipe à chaque ajout de bot','toggle',false]]},
  {id:'repair',title:'Réparation',fields:[['restore','Recréer les salons et rôles supprimés pendant une attaque','toggle',true,'Nom, type, catégorie, sujet et permissions sont rétablis. Les rôles recréés doivent être redonnés aux membres.']]},
  {id:'trust',title:'Personnes de confiance',fields:[['trustedRoles','Rôles jamais sanctionnés (10 au maximum)','roles'],['trustedUsers','Membres jamais sanctionnés (identifiants Discord, un par ligne, 20 au maximum)','textarea']]}
 ]},
 advancedlogs:{sections:[
  {id:'main',fields:[['enabled','Activer les journaux','toggle'],['staffChannel','Salon par défaut des journaux','channel','','Un salon invisible pour @everyone. Chaque catégorie peut avoir son propre salon ci-dessous.'],['ignoreBots','Ignorer les messages des bots et les actions d’Opale','toggle',true],['ignoreChannels','Salons et catégories ignorés','channels']]},
  {id:'messages',title:'Messages',fields:[...ADV_LOG('messages','Messages supprimés et modifiés',true),['content','Recopier le contenu des messages','toggle',false,'Le texte des messages supprimés ou modifiés est recopié dans le salon des journaux. Pense à l’indiquer dans ton règlement.']]},
  {id:'joins',title:'Arrivées et départs',fields:ADV_LOG('joins','Arrivées et départs des membres',false)},
  {id:'members',title:'Membres',fields:ADV_LOG('members','Changements de pseudo et de rôles',true)},
  {id:'moderation',title:'Modération',fields:ADV_LOG('moderation','Bannissements, expulsions et exclusions temporaires',false)},
  {id:'server',title:'Serveur',fields:ADV_LOG('server','Salons, rôles, émojis, invitations et réglages du serveur',true)},
  {id:'voice',title:'Vocal',fields:ADV_LOG('voice','Entrées, sorties et déplacements en vocal',false)}
 ]},
 advancedcontests:{sections:[
  {id:'main',fields:[['enabled','Activer les concours','toggle'],['color','Couleur des concours','color','#aabfa8'],['pingRole','Rôle mentionné à chaque nouveau concours (optionnel)','role'],['managerRole','Rôle autorisé à lancer des concours (optionnel)','role','','Les membres qui peuvent gérer le serveur le peuvent toujours.'],['dmWinners','Prévenir les gagnants en message privé','toggle',true]]},
  {id:'bonus',title:'Chances en plus',help:'Un membre qui a l’un de ces rôles compte plusieurs fois dans le tirage. S’il en a plusieurs, le meilleur bonus s’applique.',list:{key:'bonus',max:5,add:'un rôle',name:r=>(advRoleName(r.role)||'Rôle')+' · '+(r.entries||2)+' chances',fields:[['role','Rôle','role'],['entries','Nombre de chances (2 à 10)','number',2]]}}
 ]},
 economy:{sections:[
  {id:'main',fields:[['enabled','Activer l’économie','toggle'],['currencyName','Nom de la monnaie (au pluriel)','text','pièces virtuelles'],['currencySymbol','Symbole ou émoji (facultatif)','text',''],['amount','Récompense quotidienne (1 à 1000)','number',100]]},
  {id:'earn',title:'Pièces gagnées en discutant',help:'À chaque message, au plus une fois par délai, le membre gagne un montant tiré au hasard entre le minimum et le maximum. Laisse 0 et 0 pour ne rien donner.',fields:[['msgMin','Gain minimum par message (0 à 100)','number',0],['msgMax','Gain maximum par message (0 à 100)','number',0],['msgCooldown','Délai entre deux gains (10 à 3600 secondes)','number',60],['noEarnChannels','Salons et catégories sans gain','channels']]}
 ]},
 youtube:{sections:[
  {id:'main',fields:[['enabled','Activer les alertes','toggle']]},
  {id:'feeds',title:'Chaînes suivies',help:'Opale vérifie chaque chaîne toutes les 5 minutes. La première lecture n’annonce rien : seules les vidéos publiées ensuite sont annoncées.',list:{key:'feeds',max:10,add:'une chaîne',name:r=>r.label||r.source||'Nouvelle chaîne',fields:[['source','Lien de la chaîne YouTube (youtube.com/@nom)','text'],['label','Nom affiché dans cette liste (optionnel)','text'],['channel','Salon des annonces','channel'],['role','Rôle à mentionner (optionnel)','role'],['everyone','Mentionner @everyone','toggle',false],['message','Message d’annonce','textarea','Nouvelle vidéo de {name} : {title}\n{url}','Variables : {name} (chaîne), {title} (titre), {url} (lien).']]}}
 ]},
 twitch:{sections:[
  {id:'main',fields:[['enabled','Activer les alertes','toggle']]},
  {id:'feeds',title:'Chaînes suivies',help:'Opale vérifie toutes les chaînes toutes les 2 minutes et annonce chaque live une seule fois.',list:{key:'feeds',max:10,add:'une chaîne',name:r=>r.label||r.source||'Nouvelle chaîne',fields:[['source','Lien de la chaîne Twitch','text'],['label','Nom affiché dans cette liste (optionnel)','text'],['channel','Salon des annonces','channel'],['role','Rôle à mentionner (optionnel)','role'],['everyone','Mentionner @everyone','toggle',false],['message','Message d’annonce','textarea','🔴 {name} est en live : {title}\n{url}','Variables : {name} (chaîne), {title} (titre), {url} (lien), {game} (jeu).']]}}
 ]},
 commands:{sections:[
  {id:'main',fields:[['enabled','Activer les commandes personnalisées','toggle']]},
  {id:'items',title:'Commandes',help:'Les membres tapent <code>!nom</code> dans un salon, ou <code>/commande nom</code>.',list:{key:'items',max:50,add:'une commande',name:r=>'!'+(r.command||'nouvelle')+(r.enabled===false?' (désactivée)':''),fields:[
   ['enabled','Commande active','toggle',true],['command','Nom (sans !)','text'],['aliases','Autres noms possibles (séparés par des espaces)','text'],
   ['response','Réponse','textarea','','Variables : {user} (mention), {user.name}, {server}, {channel}, {count} (membres), {args} (texte après la commande), {arg1}…{arg9}, {mention} (membre mentionné), {random:a|b|c}. Pour une réponse au hasard parmi plusieurs, sépare-les par une ligne contenant ---.'],
   ['style','Présentation','choice',[['text','Texte simple'],['embed','Encadré coloré']]],['title','Titre de l’encadré (optionnel)','text'],['color','Couleur de l’encadré','color','#aabfa8'],
   ['dm','Répondre en message privé','toggle',false],['deleteTrigger','Effacer le message de la commande','toggle',false],['cooldown','Délai par membre, en secondes (0 = aucun)','number',0],
   ['roles','Réservée aux rôles (optionnel)','roles'],['channels','Utilisable seulement dans ces salons (optionnel)','channels'],
   ['roleAction','Action sur les rôles du membre','choice',[['','Aucune'],['add','Donner un rôle'],['remove','Retirer un rôle'],['toggle','Donner ou retirer (alterner)']]],['actionRole','Rôle concerné','role']]}}
 ]},
 scheduled:{sections:[
  {id:'main',fields:[['enabled','Activer les messages programmés','toggle']]},
  {id:'items',title:'Messages',help:'L’heure est celle de cet appareil. Un message qui se répète garde la même heure après le changement d’heure.',list:{key:'items',max:25,add:'un message',name:r=>(r.name||(r.message||'').slice(0,40)||'Nouveau message')+(r.enabled===false?' (en pause)':''),fields:[
   ['enabled','Message actif','toggle',true],['name','Nom (visible par toi seulement)','text'],['channel','Salon','channel'],['when','Date et heure du premier envoi','datetime-local'],
   ['repeat','Répétition','choice',[['Une seule fois','Une seule fois'],['Chaque heure','Toutes les heures'],['Chaque jour','Chaque jour'],['En semaine','En semaine (lundi au vendredi)'],['Chaque semaine','Chaque semaine'],['Chaque mois','Chaque mois']]],
   ['message','Message','textarea'],['style','Présentation','choice',[['text','Texte simple'],['embed','Encadré coloré']]],['title','Titre de l’encadré (optionnel)','text'],['color','Couleur de l’encadré','color','#aabfa8'],['image','Image de l’encadré (lien https, optionnel)','text'],
   ['role','Rôle à mentionner (optionnel)','role'],['pin','Épingler le message','toggle',false],['replace','Supprimer le message précédent à chaque envoi','toggle',false,'Pratique pour un rappel quotidien : un seul message visible à la fois.']]}}
 ]},
 modmail:{sections:[
  {id:'main',fields:[['enabled','Activer la messagerie avec l’équipe','toggle'],['category','Catégorie des conversations','category'],['staff','Rôles de l’équipe (5 au maximum)','roles'],['mentionStaff','Mentionner l’équipe à chaque nouvelle conversation','toggle',false],['anonymous','Réponses anonymes','toggle',false,'Le membre voit « L’équipe de ton serveur » au lieu du pseudo de la personne qui répond.']]},
  {id:'texts',title:'Messages',fields:[['greeting','Message envoyé à l’ouverture','textarea','Merci pour ton message ! L’équipe de {server} te répondra ici dès que possible.'],['closeMessage','Message envoyé à la fermeture','textarea','La conversation avec l’équipe de {server} est terminée. Tu peux nous réécrire à tout moment.']]},
  {id:'panel',title:'Panneau « Écrire à l’équipe » (optionnel)',fields:[['panelChannel','Salon du panneau','channel'],['panelText','Texte du panneau','textarea','Une question, un souci ? Écris à l’équipe : la conversation reste privée.']]},
  {id:'close',title:'Fermeture et sécurité',fields:[['logChannel','Salon privé des transcriptions (optionnel)','channel','','Chaque conversation fermée y est archivée en fichier HTML. Le salon doit être invisible pour @everyone.'],['transcriptDM','Envoyer aussi la transcription au membre','toggle',false],['blockedRole','Rôle qui ne peut pas écrire à l’équipe (optionnel)','role']]}
 ]},
 counters:{sections:[
  {id:'main',fields:[['enabled','Activer les compteurs','toggle'],['category','Catégorie où créer les salons (optionnel)','category']]},
  {id:'counters',title:'Compteurs',help:'Variables : {members} membres, {humans} humains, {bots} bots, {boosts} boosts, {tier} niveau de boost, {channels} salons, {roles} rôles, {xp} membres classés. Discord autorise 2 changements de nom toutes les 10 minutes par salon : les nombres sont mis à jour toutes les 10 minutes.',list:{key:'counters',max:10,add:'un compteur',name:r=>r.template||'Nouveau compteur',fields:[['template','Nom du salon','text','👥 Membres : {members}'],['channel','Salon vocal (laisse vide pour qu’Opale le crée)','voice']]}}
 ]},
 botprofile:{sections:[
  {id:'main',fields:[['enabled','Activer le profil personnalisé','toggle'],['nickname','Surnom sur ce serveur (vide = Opale)','text'],['bio','Biographie sur ce serveur (190 caractères)','textarea','','Visible dans le profil d’Opale sur ce serveur uniquement.']]}
 ]},
 backups:{sections:[
  {id:'main',fields:[['enabled','Activer les sauvegardes automatiques','toggle',false,'Une sauvegarde des réglages d’Opale chaque jour, gardée 7 jours. Ni messages, ni soldes, ni XP.']]}
 ]},
 suggestions:{sections:[
  {id:'main',fields:[['enabled','Activer les suggestions','toggle'],['channel','Salon des suggestions','channel'],['panelText','Texte du panneau « Proposer une idée »','textarea','Une idée pour améliorer le serveur ? Propose-la ici, la communauté vote.'],['staffRoles','Rôles de l’équipe qui donnent les statuts (5 au maximum)','roles','','Les membres qui peuvent gérer les messages le peuvent toujours.']]},
  {id:'options',title:'Options',fields:[['threads','Ouvrir un fil de discussion sous chaque suggestion','toggle',false],['anonymous','Suggestions anonymes','toggle',false,'Le pseudo n’est pas affiché ; l’équipe le voit en cliquant sur « Gérer ».'],['dmAuthor','Prévenir l’auteur en privé quand le statut change','toggle',true],['decisionChannel','Salon où recopier les décisions (optionnel)','channel'],['cooldown','Délai entre deux suggestions d’un membre (secondes)','number',60]]}
 ]},
 starboard:{sections:[
  {id:'main',fields:[['enabled','Activer le starboard','toggle'],['publicChannel','Salon du starboard','channel','','Un salon public. Seuls les messages des salons publics, non réservés aux adultes, sont recopiés.'],['emoji','Émoji qui compte','emoji'],['threshold','Nombre de réactions nécessaires (1 à 50)','number',3]]},
  {id:'sources',title:'Salons surveillés',fields:[['allPublic','Surveiller tous les salons publics','toggle',false],['sources','Sinon, ces salons','channels'],['ignored','Salons ignorés','channels']]},
  {id:'options',title:'Options',fields:[['selfStar','Compter la réaction de l’auteur du message','toggle',false],['linkOnly','Publier seulement un lien (sans recopier le message)','toggle',false]]}
 ]},
 events:{sections:[
  {id:'main',fields:[['enabled','Activer les événements','toggle'],['channel','Salon des panneaux par défaut','channel']]},
  {id:'items',title:'Événements',help:'Enregistre, puis publie le panneau de chaque événement. Les réponses s’affichent en direct sur le panneau.',list:{key:'items',max:10,add:'un événement',extra:'publish',name:r=>r.title||'Nouvel événement',fields:[
   ['title','Titre','text'],['description','Description','textarea'],['start','Début (heure de cet appareil)','datetime-local'],['end','Fin (optionnel)','datetime-local'],
   ['voice','Salon vocal de l’événement (optionnel)','voice'],['location','Ou lieu (texte libre, optionnel)','text'],['image','Image (lien https, optionnel)','text'],['channel','Salon du panneau (sinon celui par défaut)','channel'],
   ['capacity','Nombre de places (0 = illimité)','number',0],['remindMinutes','Rappel en privé … minutes avant (0 = aucun)','number',0],['role','Rôle donné aux participants (retiré après l’événement)','role'],
   ['native','Créer aussi l’événement Discord (onglet « Événements »)','toggle',false]]}}
 ]},
 diagnostics:{sections:[
  {id:'main',help:'Le diagnostic vérifie les permissions d’Opale, la place de son rôle et chaque module actif (salons supprimés, rôles impossibles à donner…). Sur Discord : <code>!diagnostic</code> (administrateurs).',fields:[['enabled','Activer la commande !diagnostic','toggle']]}
 ]},
 rss:{sections:[
  {id:'main',fields:[['enabled','Activer les flux RSS','toggle']]},
  {id:'feeds',title:'Flux suivis',help:'Adresse HTTPS d’un flux RSS ou Atom public (blog, actualités, Reddit, podcast…). Vérifiés toutes les 10 minutes, jusqu’à 3 nouveautés par passage. La première lecture ne publie rien. Variables : {title}, {url}, {feed}.',list:{key:'feeds',max:10,add:'un flux',name:r=>r.label||String(r.source||'Nouveau flux').replace(/^https:\/\//,'').slice(0,60),fields:[['source','Adresse du flux (https://…)','text'],['label','Nom affiché (optionnel)','text'],['channel','Salon','channel'],['role','Rôle à mentionner (optionnel)','role'],['style','Présentation','choice',[['embed','Encadré avec image'],['text','Texte simple']]],['message','Message','textarea','📰 **{title}**\n{url}']]}}
 ]},
 quests:{sections:[
  {id:'main',help:'Chaque jour, chaque membre reçoit quelques quêtes tirées dans ta liste. <code>!quete</code> montre la progression, <code>!reclamer</code> donne les pièces (module Économie).',fields:[['enabled','Activer les quêtes','toggle'],['perDay','Quêtes par membre et par jour (1 à 5)','number',3]]},
  {id:'pool',title:'Quêtes possibles',list:{key:'pool',max:20,add:'une quête',name:r=>(r.label||({messages:'Écrire des messages',thanks:'Remercier des membres',quiz:'Points au quiz',counting:'Compter juste',daily:'Récompense du jour'}[r.type]||'Nouvelle quête'))+(r.goal&&r.type!=='daily'?' · '+r.goal:''),fields:[['type','Objectif','choice',[['messages','Écrire des messages'],['thanks','Remercier des membres (!merci)'],['quiz','Marquer des points au quiz'],['counting','Compter juste (comptage)'],['daily','Récupérer sa récompense du jour']]],['goal','Combien (ignoré pour la récompense du jour)','number',10],['reward','Pièces gagnées','number',50],['label','Texte affiché (optionnel)','text']]}}
 ]},
 achievements:{sections:[
  {id:'main',help:'Les compteurs démarrent à l’activation. <code>!succes</code> affiche les succès débloqués et ceux qui restent.',fields:[['enabled','Activer les succès','toggle'],['channel','Salon où annoncer les succès débloqués (optionnel)','channel']]},
  {id:'items',title:'Succès',list:{key:'items',max:30,add:'un succès',name:r=>((r.emoji||'🏅')+' '+(r.name||'Nouveau succès')),fields:[['name','Nom','text'],['emoji','Émoji','emoji'],['type','Objectif','choice',[['messages','Écrire des messages'],['thanks','Remercier des membres (!merci)'],['quiz','Marquer des points au quiz'],['counting','Compter juste (comptage)'],['daily','Récupérer sa récompense du jour'],['quests','Terminer des quêtes'],['level','Atteindre un niveau (module Niveaux)'],['reputation','Points de réputation']]],['goal','Combien','number',10],['role','Rôle offert (optionnel)','role']]}}
 ]},
 quiz:{sections:[
  {id:'main',help:'<code>!quiz</code> lance une partie dans le salon : les questions défilent avec un minuteur, les trois plus rapides gagnent un bonus. <code>!scorequiz</code> et <code>!topquiz</code> pour les scores, <code>!quiz stop</code> pour arrêter.',fields:[['enabled','Activer le quiz','toggle'],['channel','Salon des parties (vide = n’importe quel salon)','channel'],['perGame','Questions par partie (1 à 20)','number',5],['seconds','Secondes par question (10 à 120)','number',20],['starters','Qui peut lancer une partie','choice',[['staff','L’équipe (gérer les messages)'],['everyone','Tout le monde']]],['cooldownMinutes','Délai entre deux parties lancées par les membres, en minutes','number',10],['coinsPerPoint','Pièces virtuelles par point (0 = aucune, module Économie)','number',0]]},
  {id:'questions',title:'Questions',help:'Choix multiples : un choix par ligne (2 à 4) et le numéro de la bonne réponse. Réponse libre : la bonne réponse et ses variantes, une par ligne (majuscules, accents et articles ignorés).',list:{key:'questions',max:100,add:'une question',name:r=>(r.question||'Nouvelle question').slice(0,70),fields:[['question','Question','textarea'],['type','Type','choice',[['choice','Choix multiples (boutons)'],['text','Réponse libre (à écrire)']]],['choices','Choix, un par ligne','textarea'],['correct','Numéro de la bonne réponse (1 à 4)','number',1],['answers','Réponses acceptées, une par ligne','textarea'],['image','Image (lien https, optionnel)','text'],['points','Points (1 à 100)','number',10]]}}
 ]},
 afk:{sections:[
  {id:'main',help:'Les membres écrivent <code>!afk raison</code> ou <code>!afk 3j vacances</code>. Quand on les mentionne, Opale répond qu’ils sont absents ; à leur retour, elle liste les mentions reçues avec un lien vers chaque message.',fields:[['enabled','Activer les absences','toggle'],['maxHours','Durée maximale d’une absence, en heures (1 à 720)','number',72],['autoReturn','Fin automatique dès que le membre écrit','toggle',true],['keepMentions','Garder les mentions reçues pendant l’absence (10 au plus)','toggle',true],['nick','Ajouter « [AFK] » devant le pseudo','toggle',false,'Opale doit pouvoir gérer les pseudos, et son rôle être au-dessus de celui du membre.']]}
 ]},
 reputation:{sections:[
  {id:'main',fields:[['enabled','Activer la réputation','toggle'],['perDay','Remerciements par membre et par jour (1 à 20)','number',3],['sameTargetHours','Délai avant de remercier à nouveau la même personne, en heures (0 = aucun)','number',24],['minDays','Ancienneté minimale sur le serveur pour remercier, en jours','number',0],['logChannel','Salon du journal (optionnel)','channel']]},
  {id:'auto',title:'Merci sans commande',fields:[['autoThanks','Compter « merci @membre » écrit normalement (Opale réagit 💖)','toggle',false],['keywords','Mots de remerciement (un par ligne)','textarea','merci\nmrc\nthanks\nthank you\nthx\nty']]},
  {id:'rewards',title:'Récompenses',fields:[['stack','Cumuler les rôles gagnés (sinon seul le plus haut est gardé)','toggle',true],['staffRoles','Rôles de l’équipe pour !rep ajouter / retirer (5 au maximum)','roles']],list:{key:'rewards',title:'Paliers',max:15,add:'un palier',name:r=>(r.points||'?')+' points'+(advRoleName(r.role)?' → '+advRoleName(r.role):''),fields:[['points','Points à atteindre','number',10],['role','Rôle offert','role']]}}
 ]},
 temproles:{sections:[
  {id:'main',help:'L’équipe donne un rôle pour une durée avec <code>!roletemp @membre @rôle 2h raison</code> (ou depuis le cadre à côté) ; Opale le retire tout seul à la fin. <code>!roletemp retirer @membre @rôle</code> le retire tout de suite, <code>!rolestemp</code> liste ceux en cours.',fields:[['enabled','Activer les rôles temporaires','toggle'],['staffRoles','Rôles de l’équipe qui peuvent en donner (5 au maximum)','roles','','Les membres qui gèrent les rôles le peuvent toujours.'],['allowed','Rôles autorisés (vide = tous ceux sans droits de modération)','roles'],['dm','Prévenir le membre en message privé','toggle',true],['logChannel','Salon du journal (optionnel)','channel']]},
  {id:'panel',title:'Panneau en libre-service (optionnel)',help:'Un bouton pour que les membres prennent eux-mêmes un rôle pendant une durée fixe. Enregistre, puis publie le panneau.',fields:[['channel','Salon du panneau','channel'],['role','Rôle proposé','role'],['minutes','Durée, en minutes (1 à 10 080)','number',60]]}
 ]},
 persistentroles:{sections:[
  {id:'main',fields:[['enabled','Rendre leurs rôles aux membres qui reviennent','toggle'],['mode','Rôles rendus','choice',[['all','Tous ses rôles (sauf ceux exclus)'],['listed','Seulement les rôles choisis'],['volunteer','Ancien mode : un rôle, sur demande du membre (!rolepersistant)']]],['roles','Rôles choisis','roles','','Pour « seulement les rôles choisis » (ou le rôle de l’ancien mode).'],['excluded','Rôles jamais rendus','roles'],['days','Oublier après … jours (1 à 365)','number',30],['nick','Rendre aussi le surnom','toggle',false],['logChannel','Salon du journal (optionnel)','channel']],help:'Les rôles qui donnent des droits de modération ou d’administration ne sont jamais rendus. Garder un rôle de sanction évite qu’un membre parte et revienne pour s’en débarrasser.'}
 ]},
 statistics:{sections:[
  {id:'main',fields:[['enabled','Activer les statistiques','toggle'],['tz','Fuseau horaire du serveur','text','Europe/Paris','Les journées vont de minuit à minuit dans ce fuseau.'],['ignored','Salons et catégories ignorés','channels'],['trackMembers','Classement des membres les plus actifs (visible par l’équipe dans le dashboard)','toggle',false,'Opale compte alors les messages de chaque membre. Laisse désactivé si ta communauté préfère ne pas être suivie.']]}
 ]},
 tournaments:{sections:[
  {id:'main',fields:[['enabled','Activer le tournoi','toggle'],['channel','Salon du tournoi (panneau, tableau et annonces)','channel'],['title','Nom du tournoi','text'],['description','Description et règles','textarea'],['startAt','Début (heure de cet appareil)','datetime-local'],['image','Image (lien https, optionnel)','text']]},
  {id:'rules',title:'Déroulé',help:'Élimination directe : le tableau est tiré au sort, les exemptions sont réparties, le gagnant de chaque match passe au tour suivant. Changer le nom, la description ou la date crée un nouveau tournoi.',fields:[['maxPlayers','Nombre de places (2 à 64)','number',32],['checkinMinutes','Confirmation de présence … minutes avant le début (0 = aucune)','number',0],['autoStart','Lancer automatiquement à l’heure prévue','toggle',false],['bestOf','Format des matchs (texte affiché, ex. : BO3)','text']]},
  {id:'roles',title:'Rôles',fields:[['role','Rôle donné aux inscrits (retiré à la fin)','role'],['winnerRole','Rôle offert au vainqueur','role'],['staffRoles','Rôles de l’équipe qui gèrent le tournoi (5 au maximum)','roles','','Les membres qui gèrent le serveur ou les événements le peuvent toujours.']]}
 ]},
 sticky:{sections:[
  {id:'main',fields:[['enabled','Activer les messages collants','toggle']]},
  {id:'items',title:'Messages collants',help:'Opale remet le message en bas du salon quand celui-ci est calme depuis le délai choisi. Opale doit pouvoir gérer les messages du salon.',list:{key:'items',max:10,add:'un message collant',name:r=>(r.title||String(r.message||'').split('\n')[0]||'Nouveau message').slice(0,60),fields:[
   ['channel','Salon','channel'],['style','Présentation','choice',[['embed','Encadré coloré'],['text','Texte simple']]],['title','Titre de l’encadré (optionnel)','text'],['message','Message','textarea'],['color','Couleur de l’encadré','color','#3f6b57'],['image','Image de l’encadré (lien https, optionnel)','text'],
   ['delay','Republier après … secondes de calme (5 à 300)','number',20],['minMessages','Seulement après … nouveaux messages (1 à 50)','number',1]]}}
 ]},
 reminders:{sections:[
  {id:'main',help:'Exemples pour les membres : <code>!rappel 2h30 sortir le linge</code>, <code>!rappel demain 9h appeler Léa</code>, <code>!rappel lundi 8h réunion</code>, <code>!rappel chaque jour 21h médicaments</code>, <code>!rappels</code>, <code>!rappel annuler 2</code>.',fields:[['enabled','Activer les rappels','toggle'],['tz','Fuseau horaire du serveur','text','Europe/Paris','Pour comprendre « demain 9h » à la bonne heure.'],['allowChannel','Autoriser « !rappel ici … » (rappel dans le salon, avec mention)','toggle',true,'Si les messages privés d’un membre sont fermés, son rappel arrive aussi dans le salon où il l’a demandé.']]}
 ]},
 counting:{sections:[
  {id:'main',fields:[['enabled','Activer le comptage','toggle'],['channel','Salon du comptage','channel','','Les membres comptent à tour de rôle : 1, 2, 3…']]},
  {id:'rules',title:'Règles',fields:[['allowMath','Accepter les calculs (6*7, (10+2)/3…)','toggle',false],['allowText','Accepter du texte après le nombre','toggle',false],['sameUser','Autoriser à compter deux fois de suite','toggle',false],['onFail','En cas d’erreur','choice',[['reset','On repart de 1'],['keep','On garde le nombre (simple avertissement)']]],['deleteWrong','Effacer les mauvais nombres','toggle',false],['deleteOther','Effacer les messages qui ne sont pas des nombres (sauf l’équipe)','toggle',false]]},
  {id:'saves',title:'Protections',help:'Une protection évite de repartir de 1 après une erreur.',fields:[['saves','Activer les protections du serveur','toggle',false],['saveEvery','Une protection gagnée tous les … nombres','number',100],['maxSaves','Protections au maximum (1 à 10)','number',3]]},
  {id:'fun',title:'Récompenses',fields:[['milestone','Fêter chaque palier de … (0 = jamais)','number',100],['failRole','Rôle donné à qui casse la chaîne (optionnel)','role'],['failRoleHours','Durée de ce rôle, en heures','number',24]]}
 ]},
 autoresponses:{sections:[
  {id:'main',fields:[['enabled','Activer les réponses automatiques','toggle']]},
  {id:'rules',title:'Règles',help:'Opale répond quand un message correspond à une règle. Une seule règle répond par message : la première de la liste. Majuscules et accents sont ignorés.',list:{key:'rules',max:50,add:'une règle',name:r=>(r.name||String(r.triggers||'').split('\n')[0]||'Nouvelle règle')+(r.enabled===false?' (désactivée)':''),fields:[
   ['enabled','Règle active','toggle',true],['name','Nom (pour toi, optionnel)','text'],['triggers','Déclencheurs (un par ligne, 10 au maximum)','textarea'],
   ['match','Le message…','choice',[['contains','contient le texte'],['word','contient le mot ou l’expression entière'],['exact','est exactement le texte'],['starts','commence par le texte'],['regex','correspond à l’expression régulière']]],
   ['responses','Réponse','textarea','','Variables : {user} (mention), {user.name}, {server}, {channel}, {count} (membres), {random:a|b|c}. Pour une réponse au hasard parmi plusieurs, sépare-les par une ligne contenant ---. Vide = seulement les réactions.'],
   ['reactions','Réactions (3 émojis au maximum, séparés par des espaces)','text'],
   ['style','Présentation','choice',[['text','Texte simple'],['embed','Encadré coloré']]],['title','Titre de l’encadré (optionnel)','text'],['color','Couleur de l’encadré','color','#aabfa8'],
   ['reply','Répondre au message (sinon, simple message dans le salon)','toggle',true],['mention','Notifier l’auteur','toggle',false],['dm','Répondre en message privé','toggle',false],['deleteTrigger','Effacer le message déclencheur','toggle',false],
   ['channels','Seulement dans ces salons ou catégories (vide = partout)','channels'],['ignoredChannels','Jamais dans ces salons ou catégories','channels'],
   ['roles','Seulement pour ces rôles (vide = tout le monde)','roles'],['ignoredRoles','Jamais pour ces rôles','roles'],
   ['cooldown','Délai par membre, en secondes (0 = aucun)','number',10],['chance','Probabilité de répondre (1 à 100 %)','number',100]]}}
 ]},
 birthdays:{sections:[
  {id:'main',fields:[['enabled','Activer les anniversaires','toggle'],['channel','Salon des anniversaires','channel'],['tz','Fuseau horaire du serveur','text','Europe/Paris','Exemples : Europe/Paris, America/Montreal, Africa/Abidjan.'],['hour','Heure des souhaits (0 à 23)','number',9]]},
  {id:'wish',title:'Souhaits',help:'Variables : {user} mention, {user.name} pseudo, {age} « 🎉 25 ans ! » si l’année est connue, {age.number} l’âge seul, {server} nom du serveur.',fields:[['mode','Présentation','cardmode'],['message','Message','textarea',ADV_BIRTHDAY.message],['card','Carte d’anniversaire','card','birthday'],['ping','Notifier la personne (mention)','toggle',true],['showAge','Afficher l’âge quand l’année est connue','toggle',true],['role','Rôle donné pour la journée (optionnel)','role','','Retiré à minuit, heure du serveur.'],['dm','Envoyer aussi un message privé','toggle',false],['dmMessage','Message privé','textarea',ADV_BIRTHDAY.dmMessage]]},
  {id:'panel',title:'Panneau',help:'Un panneau avec un bouton pour enregistrer son anniversaire sans taper de commande. Enregistre, puis publie-le.',fields:[['panelChannel','Salon du panneau (sinon le salon des anniversaires)','channel'],['panelText','Texte du panneau','textarea',ADV_BIRTHDAY.panelText]]}
 ]},
 invites:{sections:[
  {id:'main',fields:[['enabled','Activer le suivi des invitations','toggle',false,'Opale a besoin de la permission « Gérer le serveur » pour lire les invitations, et de l’intention Server Members.'],['fakeDays','Compte de moins de … jours = faux compte, non compté (0 = désactivé)','number',7],['countLeft','Retirer du total les membres partis','toggle',true,'Un membre qui revient est rendu à son parrain d’origine : impossible de gonfler son total.'],['staffRoles','Rôles de l’équipe pour !bonusinvitations et !effacerinvitations (5 au maximum)','roles','','Les membres qui peuvent gérer le serveur le peuvent toujours.']]},
  {id:'join',title:'Message d’arrivée',help:'Variables : {member} mention, {member.name} pseudo, {inviter} mention du parrain, {inviter.name} pseudo du parrain, {invites} total du parrain, {code} invitation utilisée, {account.age} âge du compte, {count} nombre de membres, {server} nom du serveur. Opale ne mentionne (ping) personne.',fields:[['joinChannel','Salon des arrivées (vide = pas de message)','channel'],['joinMessage','Message quand le parrain est connu','textarea',ADV_INVITE.joinMessage],['vanityMessage','Message pour le lien personnalisé du serveur','textarea',ADV_INVITE.vanityMessage],['unknownMessage','Message quand l’invitation est inconnue','textarea',ADV_INVITE.unknownMessage]]},
  {id:'leave',title:'Message de départ',fields:[['leaveChannel','Salon des départs (vide = pas de message)','channel'],['leaveMessage','Message quand le parrain est connu','textarea',ADV_INVITE.leaveMessage],['leaveUnknownMessage','Message sans parrain connu','textarea',ADV_INVITE.leaveUnknownMessage]]},
  {id:'rewards',title:'Récompenses',fields:[['stackRewards','Cumuler les rôles gagnés (sinon seul le palier le plus haut est gardé)','toggle',true],['removeRewards','Retirer un rôle si le total repasse sous son palier','toggle',true]],list:{key:'rewards',title:'Paliers',max:15,add:'un palier',name:r=>(r.count||'?')+' invitations'+(advRoleName(r.role)?' → '+advRoleName(r.role):''),fields:[['count','Invitations à atteindre','number',5],['role','Rôle offert','role']]}}
 ]},
 tempvoice:{sections:[
  {id:'main',fields:[['enabled','Activer les vocaux temporaires','toggle'],['voiceChannel','Salon vocal « créer un salon »','voice','','Dès qu’un membre le rejoint, Opale lui crée son propre salon et l’y déplace.'],['category','Catégorie où créer les salons','category'],['nameTemplate','Nom des salons','text','Salon de {user}','{user} est remplacé par le pseudo du membre.'],['userLimit','Limite de membres par défaut (0 = sans limite)','number',0],['maxChannels','Nombre maximum de salons en même temps (1 à 50)','number',20],['panel','Afficher le panneau de contrôle dans le salon','toggle',true,'Le propriétaire peut renommer son salon, fixer une limite, le verrouiller, le masquer ou faire sortir quelqu’un. S’il part, un autre membre peut reprendre le salon.']]}
 ]},
 shop:{sections:[
  {id:'main',fields:[['enabled','Activer la boutique','toggle'],['channel','Salon du panneau (optionnel)','channel','','Pour publier la boutique avec son menu d’achat. Sans salon, les membres utilisent <code>/commande boutique</code> et <code>/commande acheter</code>.'],['title','Titre du panneau','text','Boutique'],['text','Texte d’introduction (optionnel)','textarea'],['color','Couleur','color','#aabfa8'],['logChannel','Salon du journal des achats (optionnel)','channel','','Opale y note chaque achat : pratique pour remettre un lot à la main.']]},
  {id:'items',title:'Objets en vente',help:'Les prix sont dans la monnaie virtuelle du serveur (module Économie). Aucun achat réel.',list:{key:'items',max:500,add:'un objet',name:r=>(r.name||'Nouvel objet')+(r.price?' · '+r.price:''),fields:[['name','Nom de l’objet','text'],['emoji','Émoji (optionnel)','emoji'],['price','Prix (1 à 100 000)','number',100],['description','Description (optionnel)','text'],['role','Rôle donné à l’achat (optionnel)','role'],['stock','Stock (0 = illimité)','number',0],['limit','Maximum par membre (0 = illimité)','number',0]]}}
 ]}
});
const advHas=k=>Object.hasOwn(ADV,k);
let advSerial=0;

/* Anciens réglages (un bouton, un panneau, un rôle de récompense) présentés au nouveau format. */
function advNormalize(k,c){
 const v={...c};
 if(k==='tickets'&&!Array.isArray(v.types))v.types=(v.category||v.staff)?[{id:'00000000',label:v.openLabel||'Ouvrir un ticket',category:v.category||'',staff:v.staff?[v.staff]:[],message:v.message||ADV_TICKET_MESSAGE,questions:''}]:[];
 if(k==='tickets')v.types=v.types.map(t=>({...t,questions:Array.isArray(t.questions)?t.questions.join('\n'):t.questions||''}));
 if(k==='roles'&&!Array.isArray(v.panels)){const items=Array.isArray(v.items)?v.items:v.role?[{role:v.role,button:v.button||''}]:[];v.panels=(items.length||v.channel||v.message)?[{id:'00000000',name:'Panneau 1',channel:v.channel||'',message:v.message||'',items}]:[];}
 if(k==='welcome'&&!Array.isArray(v.autoroles))v.autoroles=v.autorole?[v.autorole]:[];
 if(k==='antinuke'){if(Array.isArray(v.trustedUsers))v.trustedUsers=v.trustedUsers.join('\n');if(v.v!==2)v.restore??=false;}
 if(k==='automod'&&Array.isArray(v.scamDomains))v.scamDomains=v.scamDomains.join('\n');
 if(k==='automod'&&Array.isArray(v.nativePresets)){v.nativeProfanity=v.nativePresets.includes(1);v.nativeSexual=v.nativePresets.includes(2);v.nativeSlurs=v.nativePresets.includes(3);}
 if(k==='automod'){if(!Array.isArray(v.exemptChannels))v.exemptChannels=v.exemptChannel?[v.exemptChannel]:[];if(!Array.isArray(v.exemptRoles))v.exemptRoles=v.exemptRole?[v.exemptRole]:[];if(Array.isArray(v.allowedDomains))v.allowedDomains=v.allowedDomains.join('\n');}
 if(k==='verification'&&v.v!==2&&v.role)v.mode='command';
 if(k==='events'){const list=Array.isArray(v.items)?v.items:v.title&&v.whenAt?[{title:v.title,description:v.description,startAt:v.whenAt,channel:v.channel}]:[];v.items=list.map(x=>({...x,...(Array.isArray(v.items)?{}:{id:'legacy'}),start:x.startAt?localDate(x.startAt):'',end:x.endAt?localDate(x.endAt):''}));}
 if(k==='starboard'&&v.v!==2){v.sources=v.channel?[v.channel]:[];v.emoji=v.emoji||'⭐';v.linkOnly=v.linkOnly??!!v.channel;}
 if(k==='counters'&&!Array.isArray(v.counters))v.counters=v.voiceChannel?[{id:'00000000',channel:v.voiceChannel,template:(v.prefix||'Membres :')+' {members}'}]:[];
 if(k==='scheduled'){const list=Array.isArray(v.items)?v.items:v.channel?[{id:'legacy',channel:v.channel,message:v.message,whenAt:v.whenAt,repeat:v.repeat,enabled:!!v.enabled}]:[];v.items=list.map(x=>({...x,when:x.whenAt?localDate(x.whenAt):x.when||''}));}
 if(k==='commands'){const list=Array.isArray(v.items)?v.items:v.command?[{command:v.command,response:v.response,role:v.role}]:[];v.items=list.map(x=>({...x,roles:Array.isArray(x.roles)?x.roles:[x.role].filter(Boolean),aliases:Array.isArray(x.aliases)?x.aliases.join(' '):x.aliases||''}));}
 if((k==='youtube'||k==='twitch')&&!Array.isArray(v.feeds))v.feeds=v.source?[{id:'00000000',source:v.source,channel:v.channel||'',role:'',everyone:false}]:[];
 if(k==='shop'&&!Array.isArray(v.items))v.items=String(v.entries||'').split('\n').map(l=>l.split('=')).filter(a=>a.length===2&&a[0].trim()).map(a=>({name:a[0].trim(),price:Number(a[1])||100}));
 if(k==='rss'&&!Array.isArray(v.feeds))v.feeds=v.source?[{id:'legacy00',source:v.source,label:'',channel:v.channel||'',role:'',style:'text',message:'Nouvelle publication : {title}\n{url}'}]:[];
 if(k==='quests'&&v.v!==2){v.pool=[{type:'messages',goal:v.goal||10,reward:v.reward||50,label:''}];v.perDay??=1;}
 if(k==='quiz'&&v.v!==2){v.questions=v.question&&v.answer?[{question:v.question,type:'text',choices:'',correct:1,answers:v.answer,image:'',points:10}]:[];v.perGame??=1;v.seconds??=30;v.starters??='everyone';v.cooldownMinutes??=10;}
 if(k==='afk'&&v.v!==2){v.maxHours??=24;v.autoReturn??=false;v.keepMentions??=true;v.nick??=false;}
 if(k==='reputation'){if(v.v!==2){v.perDay??=1;v.sameTargetHours??=0;v.autoThanks??=false;v.stack??=true;}if(Array.isArray(v.keywords))v.keywords=v.keywords.join('\n');}
 if(k==='temproles'&&v.v!==2){v.dm??=true;v.staffRoles??=[];v.allowed??=[];}
 if(k==='persistentroles'&&v.v!==2){v.mode='volunteer';v.roles=v.role?[v.role]:[];v.days??=30;}
 if(k==='statistics'&&v.v!==2){v.tz??='UTC';v.trackMembers??=false;v.ignored??=[];}
 if(k==='tournaments'&&v.v!==2){v.startAt=v.whenAt||'';v.maxPlayers??=64;}
 if(k==='tournaments'&&v.startAt)v.startAt=localDate(v.startAt);
 if(k==='sticky'&&!Array.isArray(v.items))v.items=v.channel&&v.message?[{channel:v.channel,style:'embed',title:'',message:v.message,color:'#3f6b57',image:'',delay:v.delay||20,minMessages:1}]:[];
 if(k==='reminders'&&v.v!==2){v.tz??='Europe/Paris';v.allowChannel??=true;}
 if(k==='counting'&&v.v!==2){v.allowMath??=false;v.allowText??=false;v.sameUser??=false;v.onFail??='reset';v.saves??=false;v.milestone??=100;}
 if(k==='autoresponses'){const rules=Array.isArray(v.rules)?v.rules:String(v.entries||'').split('\n').map(l=>[l.slice(0,l.indexOf('=')),l.slice(l.indexOf('=')+1)]).filter(([a,b])=>a.trim()&&b.trim()).map(([a,b])=>({triggers:a.trim(),match:'exact',responses:b.trim(),channels:v.channel?[v.channel]:[],reply:true,cooldown:10,chance:100}));v.rules=rules.map(r=>({...r,triggers:Array.isArray(r.triggers)?r.triggers.join('\n'):r.triggers||''}));}
 if(k==='birthdays'&&v.v!==2){v.tz??='UTC';v.hour??=0;v.message??='🎂 Joyeux anniversaire {user} !';v.ping??=false;v.showAge??=true;v.dm??=false;}
 if(k==='invites'&&v.v!==2){v.fakeDays??=7;v.countLeft??=true;v.stackRewards??=true;v.removeRewards??=true;for(const [x,t] of Object.entries(ADV_INVITE))v[x]??=t;}
 if(k==='levels'&&v.v!==2){if(v.xp!==undefined){v.xpMin??=v.xp;v.xpMax??=v.xp;}v.announce??=v.channel?'channel':'off';if(!Array.isArray(v.rewards))v.rewards=v.reward?[{level:v.level||5,role:v.reward}]:[];}
 return v;
}

function advMulti(name,label,type,selected){
 const items=type==='roles'?state.roles.filter(r=>r.id!==state.gid):(typeof sortedChannels==='function'?sortedChannels:x=>x)(state.channels.filter(c=>[0,2,4,5,13,15,16].includes(c.type)));
 const mark=c=>type==='channels'?(typeof CHANNEL_MARK!=='undefined'?CHANNEL_MARK[c.type]||'# ':'# '):'@';
 const ids=(Array.isArray(selected)?selected:[]).filter(id=>typeof id==='string');
 const chips=ids.map(id=>{const x=items.find(i=>i.id===id);return '<span class="chip adv-chip">'+esc(x?mark(x)+x.name:'Introuvable')+'<button type="button" data-adv-chip="'+esc(id)+'" aria-label="Retirer">×</button></span>';}).join('');
 const rest=items.filter(i=>!ids.includes(i.id));
 return '<div><label>'+label+'</label><div class="adv-multi" data-adv-multi="'+type+'"><input type="hidden" name="'+esc(name)+'" data-json value="'+esc(JSON.stringify(ids))+'"><div class="chips">'+(chips||'<span class="help">Aucun pour l’instant.</span>')+'</div><select data-adv-multi-add aria-label="'+esc(label)+'"><option value="">'+(state.guild?'Ajouter…':'Connecte un serveur')+'</option>'+rest.map(i=>'<option value="'+esc(i.id)+'">'+esc(mark(i)+i.name)+'</option>').join('')+'</select></div></div>';
}
function advField(f,cfg,prefix){
 const [key,label,type,def,help]=f,id='f-'+prefix+key,name=prefix+key,value=cfg[key]??def??'';
 let html;
 if(type==='choice')html='<div><label for="'+id+'">'+label+'</label><select id="'+id+'" name="'+name+'">'+def.map(([v,l])=>'<option value="'+esc(v)+'" '+(String(cfg[key]??def[0][0])===String(v)?'selected':'')+'>'+esc(l)+'</option>').join('')+'</select></div>';
 else if(type==='color')html='<div><label for="'+id+'">'+label+'</label><input id="'+id+'" name="'+name+'" type="color" value="'+esc(/^#[0-9a-f]{6}$/i.test(value)?value:'#aabfa8')+'"></div>';
 else if(type==='roles'||type==='channels')html=advMulti(name,label,type,cfg[key]);
 else html=field([key,label,type,def],cfg,prefix);
 if(!help)return html;
 if(type==='toggle'||!html.endsWith('</div>'))return html+'<p class="help adv-after">'+help+'</p>';
 return html.slice(0,-6)+'<p class="help">'+help+'</p></div>';
}
function advRow(def,row,open){
 const prefix='a'+(advSerial++)+'-';
 const extra=def.extra==='publish'?(state.guild?'<div class="actions"><button type="button" data-adv-publish '+(row.id?'':'disabled')+'>Publier sur Discord</button></div><p class="help">'+(row.id?'Publie la dernière version enregistrée.':'Enregistre d’abord les réglages pour pouvoir publier.')+'</p>':''):def.extra==='rolepanel'?'<div class="role-preview adv-preview" aria-live="polite"><p class="eyebrow">Aperçu du panneau</p><div data-adv-preview></div></div>'+(state.guild?'<div class="actions"><button type="button" data-adv-publish '+(row.id?'':'disabled')+'>Publier ce panneau sur Discord</button></div><p class="help">'+(row.id?'Publie la dernière version enregistrée. Un panneau déjà publié n’a pas besoin d’être republié après un changement.':'Enregistre d’abord les réglages pour pouvoir publier ce panneau.')+'</p>':''):'';
 return '<details class="adv-row" data-adv-row data-prefix="'+prefix+'" data-id="'+esc(row.id||'')+'"'+(open?' open':'')+'><summary><span class="adv-row__title" data-adv-title>'+esc(def.name(row))+'</span><span class="adv-row__tools"><button type="button" data-adv-move="-1" aria-label="Monter">↑</button><button type="button" data-adv-move="1" aria-label="Descendre">↓</button><button type="button" data-adv-remove>Retirer</button></span></summary><div class="fields" data-adv-fields>'+def.fields.map(f=>advField(f,row,prefix)).join('')+'</div>'+(def.list?'<div class="adv-sub">'+advList(def.list,row[def.list.key])+'</div>':'')+extra+'</details>';
}
function advList(def,rows){
 const list=Array.isArray(rows)?rows:[];
 return (def.title?'<h4 class="adv-subtitle">'+esc(def.title)+'</h4>':'')+'<div class="adv-list" data-adv-list="'+def.key+'">'+list.map(r=>advRow(def,r,list.length===1)).join('')+'</div><button type="button" class="adv-add" data-adv-add="'+def.key+'">+ Ajouter '+def.add+'</button><p class="help">'+def.max+' au maximum.</p>';
}
/* Contenu du formulaire (remplace les champs génériques de modulePage). */
function advFields(k,cfg){
 const v=advNormalize(k,cfg||{});
 return ADV[k].sections.map(s=>'<section class="adv-section" data-adv-section="'+s.id+'">'+(s.title?'<h3>'+esc(s.title)+'</h3>':'')+(s.help?'<p class="help">'+s.help+'</p>':'')+(s.fields?'<div class="fields" data-adv-fields>'+s.fields.map(f=>advField(f,v,'')).join('')+'</div>':'')+(s.list?advList(s.list,v[s.list.key]):'')+'</section>').join('');
}

function advCollectFields(box,prefix){
 const out={};
 if(!box)return out;
 for(const e of box.querySelectorAll('[name]')){
  if(prefix&&!e.name.startsWith(prefix))continue;
  const key=e.name.slice(prefix.length);
  out[key]=e.dataset.json!==undefined?(()=>{try{return JSON.parse(e.value);}catch{return null;}})():e.type==='checkbox'?e.checked:e.type==='number'?(e.value===''?null:Number(e.value)):e.value;
 }
 return out;
}
function advCollectList(listEl,def){
 if(!listEl)return [];
 return [...listEl.children].filter(x=>x.matches('[data-adv-row]')).map(row=>{
  const out=advCollectFields(row.querySelector(':scope > [data-adv-fields]'),row.dataset.prefix);
  if(row.dataset.id)out.id=row.dataset.id;
  if(def.list)out[def.list.key]=advCollectList(row.querySelector(':scope > .adv-sub > [data-adv-list]'),def.list);
  return out;
 });
}
function advValues(k,form){
 const values={};
 if(k==='events'){const out=advValuesRaw(k,form),iso=s=>{const d=new Date(s);return s&&Number.isFinite(d.getTime())?d.toISOString():'';};out.items=(out.items||[]).map(x=>({...x,startAt:iso(x.start),endAt:iso(x.end)}));return out;}
 if(k==='tournaments'){const out=advValuesRaw(k,form),d=new Date(out.startAt);out.startAt=out.startAt&&Number.isFinite(d.getTime())?d.toISOString():'';return out;}
 if(k==='scheduled'){const out=advValuesRaw(k,form),tz=(()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'';}catch{return '';}})();const prev=Array.isArray(state.config.scheduled?.items)?state.config.scheduled.items:[];out.items=(out.items||[]).map(x=>{const d=new Date(x.when),before=prev.find(p=>p.id&&p.id===x.id);return {...x,tz,whenAt:x.when&&Number.isFinite(d.getTime())?d.toISOString():null,...(before?.monthDay?{monthDay:before.monthDay}:{})};});return out;}
 return advValuesRaw(k,form);
}
function advValuesRaw(k,form){
 const values={};
 for(const s of ADV[k].sections){
  const sec=form.querySelector('[data-adv-section="'+s.id+'"]');
  if(s.fields)Object.assign(values,advCollectFields(sec.querySelector(':scope > [data-adv-fields]'),''));
  if(s.list)values[s.list.key]=advCollectList(sec.querySelector(':scope > [data-adv-list]'),s.list);
 }
 return values;
}
/* Définition de liste correspondant à un élément .adv-list (niveau 1 ou liste imbriquée). */
function advDefOf(k,listEl){
 const parentRow=listEl.parentElement.closest('[data-adv-row]');
 if(parentRow)return advDefOf(k,parentRow.parentElement).list;
 return ADV[k].sections.find(s=>s.list?.key===listEl.dataset.advList).list;
}
function advRowValues(k,row){const def=advDefOf(k,row.parentElement);const v=advCollectFields(row.querySelector(':scope > [data-adv-fields]'),row.dataset.prefix);if(def.list)v[def.list.key]=advCollectList(row.querySelector(':scope > .adv-sub > [data-adv-list]'),def.list);return {def,v};}

function advDrawPreview(k,row){
 const box=row.querySelector(':scope > .adv-preview [data-adv-preview]');
 if(!box)return;
 const {v}=advRowValues(k,row),items=v.items||[];
 const label=x=>esc(x.button||advRoleName(x.role)||'Choisir ce rôle');
 let controls;
 if(!items.length)controls='<em class="help">Ajoute un rôle pour voir le résultat.</em>';
 else if(v.type==='menu')controls='<span class="adv-menu">'+(v.mode==='unique'?'Choisis un rôle':'Choisis tes rôles')+' ▾</span><span class="adv-menu-options">'+items.map(x=>'<span>'+emojiHtml(x.emoji)+'<span>'+label(x)+'</span></span>').join('')+'</span>';
 else if(v.type==='reactions')controls=items.map(x=>'<span class="adv-reaction">'+(emojiHtml(x.emoji)||'❔')+' 1</span>').join('');
 else controls=items.map(x=>'<span class="discord-button adv-style-'+esc(x.style||'1')+'">'+emojiHtml(x.emoji)+'<span>'+label(x)+'</span></span>').join('');
 const legend=v.type==='reactions'?items.map(x=>'<br>'+(emojiHtml(x.emoji)||'❔')+' @'+esc(advRoleName(x.role)||'rôle')+(x.description?' — '+esc(x.description):'')).join(''):'';
 box.innerHTML='<div class="discord-msg"><img src="/assets/opale.png" alt=""><div><strong>Opale</strong><span class="botbadge">APP</span><div class="adv-embed" style="border-color:'+esc(/^#[0-9a-f]{6}$/i.test(v.color)?v.color:'#aabfa8')+'">'+(v.title?'<strong>'+esc(v.title)+'</strong>':'')+'<p>'+(esc(v.message||'').replace(/\n/g,'<br>')||'<em>Texte du panneau…</em>')+legend+'</p></div><div class="discord-buttons">'+controls+'</div></div></div>';
}

function advRedrawMulti(box){
 const input=box.querySelector('input[data-json]'),label=box.parentElement.querySelector('label').innerHTML;let ids=[];try{ids=JSON.parse(input.value)||[];}catch{}
 const fresh=document.createElement('div');fresh.innerHTML=advMulti(input.name,label,box.dataset.advMulti,ids);box.parentElement.replaceWith(fresh.firstElementChild);
}

/* Branchements : listes (ajout, retrait, ordre), sélections multiples, aperçus, publication, résumés. */
function wireAdvanced(k,form){
 if(k!=='roles')wireEmojiFields(form); // app.js le fait déjà pour « roles »
 const refresh=row=>{for(let r=row;r;r=r.parentElement.closest('[data-adv-row]')){const {def,v}=advRowValues(k,r);r.querySelector(':scope > summary [data-adv-title]').textContent=def.name(v);advDrawPreview(k,r);}};
 form.querySelectorAll('[data-adv-row]').forEach(r=>advDrawPreview(k,r));
 const onEdit=e=>{const row=e.target.closest('[data-adv-row]');if(row)refresh(row);};
 form.addEventListener('input',onEdit);
 form.addEventListener('change',e=>{
  const add=e.target.closest('[data-adv-multi-add]');
  if(add&&add.value){const box=add.closest('[data-adv-multi]'),input=box.querySelector('input[data-json]');let ids=[];try{ids=JSON.parse(input.value)||[];}catch{}if(ids.length>=25){toast('25 au maximum.');add.value='';return;}ids.push(add.value);input.value=JSON.stringify(ids);const row=box.closest('[data-adv-row]');advRedrawMulti(box);if(row)refresh(row);return;}
  onEdit(e);
 });
 form.addEventListener('click',async e=>{
  const chip=e.target.closest('[data-adv-chip]');
  if(chip){const box=chip.closest('[data-adv-multi]'),input=box.querySelector('input[data-json]');let ids=[];try{ids=JSON.parse(input.value)||[];}catch{}input.value=JSON.stringify(ids.filter(id=>id!==chip.dataset.advChip));advRedrawMulti(box);return;}
  const addRow=e.target.closest('[data-adv-add]');
  if(addRow){const list=addRow.previousElementSibling,def=advDefOf(k,list);if(list.children.length>=def.max)return toast('Limite atteinte : '+def.max+' au maximum.');list.insertAdjacentHTML('beforeend',advRow(def,{},true));const row=list.lastElementChild;refresh(row);row.querySelector('input,select,textarea')?.focus({preventScroll:true});row.scrollIntoView({block:'nearest',behavior:'smooth'});return;}
  const tool=e.target.closest('[data-adv-move],[data-adv-remove]');
  if(tool){e.preventDefault();const row=tool.closest('[data-adv-row]'),parent=row.parentElement.closest('[data-adv-row]');
   if(tool.dataset.advRemove!==undefined){if(confirm('Retirer cet élément ? Le changement prendra effet après enregistrement.')){row.remove();if(parent)refresh(parent);}}
   else{const to=Number(tool.dataset.advMove)<0?row.previousElementSibling:row.nextElementSibling;if(to){if(Number(tool.dataset.advMove)<0)to.before(row);else to.after(row);if(parent)refresh(parent);}}
   return;}
  const pub=e.target.closest('[data-adv-publish]');
  if(pub){const row=pub.closest('[data-adv-row]');if(!row.dataset.id)return toast('Enregistre d’abord les réglages.');if(!confirm('Publier la version enregistrée de ce panneau dans Discord ?'))return;pub.disabled=true;try{const r=await api('/api/guilds/'+state.gid+'/publish/'+k,{method:'POST',body:JSON.stringify({panel:row.dataset.id})});toast('Panneau publié : '+r.url);pubRefresh(k);}catch(err){toast(err.message);}finally{pub.disabled=false;}}
 });
 const aside=form.parentElement.querySelector('aside');
 if(aside&&state.guild&&k==='tickets'){aside.insertAdjacentHTML('beforeend','<div id="advTickets" class="adv-aside"><h3>Activité</h3><p class="help">Chargement…</p></div>');advLoadTickets();}
 if(aside&&state.guild&&k==='automod'){aside.insertAdjacentHTML('beforeend','<div id="advAutomod" class="adv-aside"><h3>Messages retirés</h3><p class="help">Chargement…</p></div>');advLoadAutomod();}
 if(aside&&state.guild&&k==='advancedcontests'){aside.insertAdjacentHTML('beforeend','<form id="advGiveawayNew" class="adv-aside"><h3>Nouveau concours</h3><label for="gwPrize">Lot à gagner</label><input id="gwPrize" maxlength="200" required><label for="gwLength">Durée</label><div class="adv-inline"><input id="gwLength" type="number" min="1" max="1440" step="1" value="24" required><select id="gwUnit" aria-label="Unité de durée"><option value="1">minutes</option><option value="60" selected>heures</option><option value="1440">jours</option></select></div><label for="gwWinners">Nombre de gagnants (1 à 20)</label><input id="gwWinners" type="number" min="1" max="20" step="1" value="1"><label for="gwChannel">Salon</label><select id="gwChannel" required>'+channelOptions(state.channels.filter(c=>[0,5].includes(c.type)),'')+'</select><label for="gwRole">Rôle requis (optionnel)</label><select id="gwRole">'+optionList(state.roles.filter(r=>r.id!==state.gid),'','Aucun')+'</select><label for="gwLevel">Niveau minimum (0 = aucun)</label><input id="gwLevel" type="number" min="0" max="1000" step="1" value="0"><div class="actions"><button type="submit" class="primary">Lancer le concours</button></div><p class="help">Sur Discord : <code>/concours créer</code>.</p></form><div id="advGiveaways" class="adv-aside"><h3>Concours</h3><p class="help">Chargement…</p></div>');advWireGiveaways();}
 if(aside&&state.guild&&k==='events'){aside.insertAdjacentHTML('beforeend','<div id="advEvents" class="adv-aside"><h3>Inscriptions</h3><p class="help">Chargement…</p></div>');advLoadEvents();}
 if(aside&&state.guild&&k==='suggestions'){aside.insertAdjacentHTML('beforeend','<div id="advSuggestions" class="adv-aside"><h3>Suggestions</h3><p class="help">Chargement…</p></div>');advLoadSuggestions();}
 if(aside&&state.guild&&k==='backups'){aside.insertAdjacentHTML('beforeend','<div id="advBackups" class="adv-aside"><h3>Sauvegardes automatiques</h3><p class="help">Chargement…</p></div><div class="adv-aside"><h3>Restaurer un fichier</h3><p class="help">Choisis un fichier téléchargé depuis cette page. Chaque module est vérifié comme lors d’un enregistrement ; ceux qui ne passent plus (salon ou rôle supprimé) restent tels quels.</p><input type="file" id="advRestoreFile" accept=".json,application/json"><div id="advRestoreResult" aria-live="polite"></div></div>');advWireBackups();}
 if(aside&&state.guild&&k==='botprofile'){aside.insertAdjacentHTML('beforeend','<form id="advBotProfile" class="adv-aside"><h3>Appliquer sur Discord</h3><p class="help">Enregistre d’abord le surnom et la biographie, puis choisis si tu veux des images propres à ce serveur (PNG, JPG ou GIF, 2 Mo au maximum).</p><label for="bpAvatar">Avatar (optionnel)</label><input id="bpAvatar" type="file" accept="image/png,image/jpeg,image/gif"><label class="adv-check"><input type="checkbox" id="bpResetAvatar"> Revenir à l’avatar habituel</label><label for="bpBanner">Bannière (optionnel)</label><input id="bpBanner" type="file" accept="image/png,image/jpeg,image/gif"><label class="adv-check"><input type="checkbox" id="bpResetBanner"> Revenir à la bannière habituelle</label><div class="actions"><button type="submit" class="primary">Appliquer le profil</button></div></form>');advWireBotProfile();}
 if(aside&&state.guild&&k==='counters'){aside.insertAdjacentHTML('beforeend','<div class="adv-aside"><h3>Créer les salons</h3><p class="help">Opale crée un salon vocal verrouillé pour chaque compteur sans salon. Enregistre d’abord tes compteurs.</p><div class="actions"><button type="button" id="advCountersCreate">Créer les salons manquants</button></div></div>');aside.querySelector('#advCountersCreate').onclick=async e=>{const b=e.currentTarget;if(!confirm('Créer les salons des compteurs sans salon ?'))return;b.disabled=true;try{const r=await api('/api/guilds/'+state.gid+'/moduleaction/counters',{method:'POST',body:JSON.stringify({action:'create'})});state.config.counters=r.config;toast(r.created?r.created+' salon(s) créé(s).':'Tous les compteurs ont déjà un salon.');render();}catch(err){toast(err.message);}finally{b.disabled=false;}};}
 if(aside&&state.guild&&k==='modmail'){aside.insertAdjacentHTML('beforeend','<div id="advModmail" class="adv-aside"><h3>Conversations</h3><p class="help">Chargement…</p></div>');advLoadModmail();}
 if(aside&&state.guild&&k==='shop'){aside.insertAdjacentHTML('beforeend','<div id="advShop" class="adv-aside"><h3>Ventes</h3><p class="help">Chargement…</p></div>');advLoadShop();}
 if(aside&&state.guild&&k==='antiraid'){aside.insertAdjacentHTML('beforeend','<div id="advRaid" class="adv-aside"><h3>Mode raid</h3><p class="help">Chargement…</p></div>');advLoadRaid();}
 if(aside&&state.guild&&k==='diagnostics'){aside.insertAdjacentHTML('beforeend','<div id="advDiag" class="adv-aside"><h3>Diagnostic</h3><p class="help">Vérifie tout ton serveur en quelques secondes.</p><div class="actions"><button type="button" id="advDiagRun">Lancer le diagnostic</button></div><div id="advDiagOut"></div></div>');document.querySelector('#advDiagRun').onclick=async e=>{const b=e.currentTarget,out=document.querySelector('#advDiagOut');b.disabled=true;out.innerHTML='<p class="help">Vérification…</p>';try{const d=await api('/api/guilds/'+state.gid+'/extra/diagnostics');const name=k=>(typeof modules!=='undefined'&&modules[k]?.name)||k;const miss=d.permissions.filter(p=>!p.ok);out.innerHTML='<h3>Permissions</h3>'+(miss.length?miss.map(p=>'<div class="listrow"><span>❌ '+esc(p.label)+'</span></div>').join(''):'<p class="help">✅ Toutes les permissions utiles sont accordées.</p>')+'<h3>Rôle d’Opale</h3><p class="help">'+(d.role.above?'⚠️ '+esc(d.role.above)+' rôle(s) au-dessus de « '+esc(d.role.name)+' » : monte le rôle d’Opale dans Paramètres du serveur > Rôles.':'✅ Le rôle « '+esc(d.role.name)+' » est en haut de la liste.')+'</p><h3>Membres</h3><p class="help">'+(d.memberEvents?'✅ Arrivées et départs suivis.':'⚠️ Intention Server Members désactivée : active-la dans le portail Discord et mets ENABLE_MEMBER_EVENTS=true sur Hostinger.')+'</p><h3>Modules actifs</h3>'+(d.modules.length?d.modules.map(m=>'<div class="listrow"><span>'+(m.ok?'✅ ':'⚠️ ')+esc(name(m.key))+(m.ok?'':'<br><small>'+esc(m.error)+'</small>')+'</span></div>').join(''):'<p class="help">Aucun module actif.</p>');}catch(err){out.innerHTML='<p class="help">'+esc(err.message)+'</p>';}finally{b.disabled=false;}};}
 if(aside&&state.guild&&k==='reputation'){aside.insertAdjacentHTML('beforeend','<div id="advRep" class="adv-aside"><h3>Classement</h3><p class="help">Chargement…</p></div>');(async()=>{const box=document.querySelector('#advRep'),gid=state.gid;try{const d=await api('/api/guilds/'+gid+'/extra/reputation');if(!box.isConnected||gid!==state.gid)return;box.innerHTML='<h3>Classement</h3>'+(d.top.length?d.top.map(x=>'<div class="listrow"><span>'+esc(x.rank)+'. '+esc(x.name||x.user)+'</span><small>'+esc(Number(x.points).toLocaleString('fr-FR'))+' pts</small></div>').join('')+'<p class="help">'+esc(d.members)+' membre'+(d.members>1?'s':'')+' remercié'+(d.members>1?'s':'')+', '+esc(d.total)+' merci au total. Sur Discord : <code>!toprep</code> (module Classement réputation).</p>':'<p class="help">Personne n’a encore été remercié.</p>');}catch(e){if(box.isConnected)box.innerHTML='<h3>Classement</h3><p class="help">'+esc(e.message)+'</p>';}})();}
 if(aside&&state.guild&&k==='temproles'){aside.insertAdjacentHTML('beforeend','<div id="advTemp" class="adv-aside"><h3>En cours</h3><p class="help">Chargement…</p></div><form id="advTempForm" class="adv-aside"><h3>Donner un rôle temporaire</h3><label for="advTempUser">Identifiant Discord du membre</label><input id="advTempUser" inputmode="numeric" pattern="[0-9]{17,20}" required><label for="advTempRole">Rôle</label><select id="advTempRole" required></select><label for="advTempDur">Durée (30m, 2h, 3j, 1sem…)</label><input id="advTempDur" value="1j" maxlength="20"><label for="advTempWhy">Raison (optionnel)</label><input id="advTempWhy" maxlength="300"><div class="actions"><button type="submit">Donner</button></div></form>');advLoadTemp();}
 if(aside&&state.guild&&k==='statistics'){aside.insertAdjacentHTML('beforeend','<div id="advStats" class="adv-aside"><h3>Activité</h3><p class="help">Chargement…</p></div>');advLoadStats();}
 if(aside&&state.guild&&k==='tournaments'){aside.insertAdjacentHTML('beforeend','<div id="advTourney" class="adv-aside"><h3>Tournoi</h3><p class="help">Chargement…</p></div>');advLoadTourney();}
 if(aside&&state.guild&&k==='sticky'){aside.insertAdjacentHTML('beforeend','<div class="adv-aside"><h3>Publier maintenant</h3><p class="help">Après avoir modifié un message, enregistre puis publie-le pour remplacer l’ancien tout de suite.</p><div class="actions"><button type="button" id="advStickyNow">Publier les messages collants</button></div></div>');document.querySelector('#advStickyNow').onclick=async e=>{const b=e.currentTarget;b.disabled=true;try{const r=await api('/api/guilds/'+state.gid+'/moduleaction/sticky',{method:'POST',body:'{}'});toast(r.posted+' message'+(r.posted>1?'s':'')+' publié'+(r.posted>1?'s':'')+'.');}catch(err){toast(err.message);}finally{b.disabled=false;}};}
 if(aside&&state.guild&&k==='reminders'){aside.insertAdjacentHTML('beforeend','<div id="advReminders" class="adv-aside"><h3>Rappels en cours</h3><p class="help">Chargement…</p></div>');(async()=>{const box=document.querySelector('#advReminders'),gid=state.gid;try{const d=await api('/api/guilds/'+gid+'/extra/reminders');if(!box.isConnected||gid!==state.gid)return;box.innerHTML='<h3>Rappels en cours</h3><div class="listrow"><span>Rappels programmés</span><b>'+esc(d.total)+'</b></div><div class="listrow"><span>Membres</span><small>'+esc(d.members)+'</small></div><div class="listrow"><span>Qui se répètent</span><small>'+esc(d.repeating)+'</small></div><p class="help">Le texte des rappels reste privé : il n’est pas affiché ici.</p>';}catch(e){if(box.isConnected)box.innerHTML='<h3>Rappels en cours</h3><p class="help">'+esc(e.message)+'</p>';}})();}
 if(aside&&state.guild&&k==='counting'){aside.insertAdjacentHTML('beforeend','<div id="advCounting" class="adv-aside"><h3>Partie en cours</h3><p class="help">Chargement…</p></div><form id="advCountSet" class="adv-aside"><h3>Changer le prochain nombre</h3><label for="advCountValue">Prochain nombre</label><input id="advCountValue" type="number" min="1" step="1" required><div class="actions"><button type="submit">Appliquer</button></div><p class="help">Sur Discord : <code>!compteur fixer 120</code>.</p></form>');advLoadCounting();const f=document.querySelector('#advCountSet');f.onsubmit=async e=>{e.preventDefault();try{const r=await api('/api/guilds/'+state.gid+'/moduleaction/counting',{method:'POST',body:JSON.stringify({action:'set',value:Number(f.querySelector('#advCountValue').value)})});toast('Prochain nombre : '+r.next+'.');advLoadCounting();}catch(err){toast(err.message);}};}
 if(aside&&state.guild&&k==='autoresponses'){aside.insertAdjacentHTML('beforeend','<form id="advAutoTest" class="adv-aside"><h3>Tester</h3><p class="help">Enregistre, puis écris un message pour voir quelle règle répondrait.</p><label for="advAutoText">Message</label><textarea id="advAutoText" rows="3" maxlength="2000" required></textarea><div class="actions"><button type="submit">Tester</button></div><div id="advAutoResult"></div></form>');const f=document.querySelector('#advAutoTest');f.onsubmit=async e=>{e.preventDefault();const out=f.querySelector('#advAutoResult');try{const r=await api('/api/guilds/'+state.gid+'/moduleaction/autoresponses',{method:'POST',body:JSON.stringify({action:'test',text:f.querySelector('#advAutoText').value})});out.innerHTML=r.match?'<p class="help">Règle '+esc(r.match.index)+' : <b>'+esc(r.match.name)+'</b></p>'+(r.match.response?'<p class="adv-quote">'+esc(r.match.response)+'</p>':'')+(r.match.reactions?'<p class="help">Réactions : '+esc(r.match.reactions)+'</p>':''):'<p class="help">Aucune règle ne répondrait à ce message.</p>';}catch(err){out.innerHTML='<p class="help">'+esc(err.message)+'</p>';}};}
 if(aside&&state.guild&&k==='birthdays'){aside.insertAdjacentHTML('beforeend','<div id="advBirthdays" class="adv-aside"><h3>Prochains anniversaires</h3><p class="help">Chargement…</p></div><form id="advBdayForm" class="adv-aside"><h3>Anniversaire d’un membre</h3><label for="advBdayUser">Identifiant Discord du membre</label><input id="advBdayUser" inputmode="numeric" pattern="[0-9]{17,20}" required><label for="advBdayDate">Date (JJ-MM ou JJ-MM-AAAA)</label><input id="advBdayDate" placeholder="25-12" maxlength="10"><div class="actions"><button type="submit" data-bday="set">Enregistrer</button><button type="submit" data-bday="delete">Effacer</button></div><p class="help">Les membres le font eux-mêmes avec <code>!anniversaire 25-12</code> ou le panneau.</p></form>');advLoadBirthdays();advWireBirthdays();}
 if(aside&&state.guild&&k==='invites'){aside.insertAdjacentHTML('beforeend','<div id="advInvites" class="adv-aside"><h3>Classement</h3><p class="help">Chargement…</p></div><form id="advInvBonus" class="adv-aside"><h3>Bonus d’un membre</h3><label for="advInvUser">Identifiant Discord du membre</label><input id="advInvUser" inputmode="numeric" pattern="[0-9]{17,20}" required><label for="advInvAmount">Bonus (négatif pour retirer)</label><input id="advInvAmount" type="number" min="-100000" max="100000" step="1" value="5"><div class="actions"><button type="submit" data-inv="bonus">Appliquer</button><button type="submit" data-inv="reset">Remettre à zéro</button></div><p class="help">Sur Discord : <code>!bonusinvitations @membre 5</code>.</p><div class="actions"><button type="button" class="danger" id="advInvResetAll">Effacer tout le classement</button></div></form>');advLoadInvites();advWireInvites();}
 if(aside&&state.guild&&k==='levels'){aside.insertAdjacentHTML('beforeend','<div id="advLevels" class="adv-aside"><h3>Classement</h3><p class="help">Chargement…</p></div><form id="advXp" class="adv-aside"><h3>Gérer l’XP d’un membre</h3><label for="advXpUser">Identifiant Discord du membre</label><input id="advXpUser" inputmode="numeric" pattern="[0-9]{17,20}" required><label for="advXpAmount">Quantité d’XP</label><input id="advXpAmount" type="number" min="0" max="100000000" step="1" value="100"><div class="actions"><button type="submit" data-xp="add">Donner</button><button type="submit" data-xp="remove">Retirer</button><button type="submit" data-xp="set">Fixer</button><button type="submit" data-xp="reset">Remettre à zéro</button></div><p class="help">Sur Discord, l’équipe peut aussi utiliser <code>/xp</code>.</p><div class="actions"><button type="button" class="danger" id="advXpResetAll">Remettre tout le classement à zéro</button></div></form>');advLoadLevels();advWireXp();}
}
async function advLoadTickets(){
 const box=document.querySelector('#advTickets'),gid=state.gid;if(!box)return;
 try{const d=await api('/api/guilds/'+gid+'/extra/tickets');if(!box.isConnected||gid!==state.gid)return;
  const prio={low:'🟢',normal:'🔵',high:'🟠',urgent:'🔴'};
  box.innerHTML='<h3>Activité</h3><div class="listrow"><span>Tickets ouverts</span><strong>'+esc(d.open)+'</strong></div><div class="listrow"><span>Tickets archivés</span><strong>'+esc(d.archived)+'</strong></div><div class="listrow"><span>Ouverts depuis la v1.2</span><strong>'+esc(d.opened)+'</strong></div><div class="listrow"><span>Fermés depuis la v1.2</span><strong>'+esc(d.closed)+'</strong></div><div class="listrow"><span>Note moyenne</span><strong>'+(d.rating===null?'—':esc(String(d.rating).replace('.',','))+' / 5 ('+esc(d.ratingCount)+')')+'</strong></div><div class="listrow"><span>Première réponse</span><strong>'+(d.firstReplyMinutes===null?'—':esc(d.firstReplyMinutes)+' min en moyenne')+'</strong></div>'+(d.tickets.length?'<h3>En cours</h3>'+d.tickets.map(t=>'<div class="listrow"><span>'+(prio[t.priority]||'')+' #'+esc(t.name)+(t.type?'<br><small>'+esc(t.type)+(t.ownerName?' · '+esc(t.ownerName):'')+'</small>':'')+'</span><small>'+(t.claimedBy?'Pris en charge':'En attente')+'</small></div>').join(''):'');
 }catch(e){if(box.isConnected)box.innerHTML='<h3>Activité</h3><p class="help">'+esc(e.message)+'</p>';}
}
async function advLoadAutomod(){
 const box=document.querySelector('#advAutomod'),gid=state.gid;if(!box)return;
 try{const d=await api('/api/guilds/'+gid+'/extra/automod');if(!box.isConnected||gid!==state.gid)return;
  box.innerHTML='<h3>Messages retirés</h3>'+(d.total?d.rules.filter(r=>r.count).map(r=>'<div class="listrow"><span>'+esc(r.label)+'</span><strong>'+esc(r.count)+'</strong></div>').join('')+'<p class="help">'+esc(d.total)+' au total'+(d.since?' depuis le '+esc(new Date(d.since).toLocaleDateString('fr-FR')):'')+'.</p>':'<p class="help">Aucun message retiré pour l’instant.</p>')+(d.native&&d.native.length?'<h3>Protections natives de Discord</h3>'+d.native.map(n=>'<div class="listrow"><span>'+(n.ok?'✅ ':'⚠️ ')+esc({spam:'Spam',mentions:'Mentions en masse',presets:'Insultes et contenus sensibles',words:'Mots interdits',all:'Toutes'}[n.kind]||n.kind)+(n.ok?'':'<br><small>'+esc(n.error)+'</small>')+'</span></div>').join(''):'');
 }catch(e){if(box.isConnected)box.innerHTML='<h3>Messages retirés</h3><p class="help">'+esc(e.message)+'</p>';}
}
async function advLoadGiveaways(){
 const box=document.querySelector('#advGiveaways'),gid=state.gid;if(!box)return;
 try{const list=await api('/api/guilds/'+gid+'/extra/advancedcontests');if(!box.isConnected||gid!==state.gid)return;
  const when=iso=>new Date(iso).toLocaleString('fr-FR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
  const row=g=>'<div class="listrow adv-gw"><span>'+esc(g.prize)+'<br><small>'+(g.cancelled?'Annulé':g.closed?'Terminé le '+esc(when(g.endAt)):'Fin le '+esc(when(g.endAt)))+' · '+esc(g.participants)+' participant'+(g.participants>1?'s':'')+'</small></span><span class="adv-gw__tools">'+(g.closed?(g.cancelled?'':'<button type="button" data-gw="reroll" data-id="'+esc(g.id)+'">Relancer</button>'):'<button type="button" data-gw="end" data-id="'+esc(g.id)+'">Terminer</button><button type="button" data-gw="cancel" data-id="'+esc(g.id)+'">Annuler</button>')+'</span></div>';
  const open=list.filter(g=>!g.closed),closed=list.filter(g=>g.closed).slice(0,5);
  box.innerHTML='<h3>Concours en cours</h3>'+(open.length?open.map(row).join(''):'<p class="help">Aucun concours en cours.</p>')+(closed.length?'<h3>Terminés récemment</h3>'+closed.map(row).join(''):'');
 }catch(e){if(box.isConnected)box.innerHTML='<h3>Concours</h3><p class="help">'+esc(e.message)+'</p>';}
}
function advWireGiveaways(){
 const form=document.querySelector('#advGiveawayNew'),box=document.querySelector('#advGiveaways'),gid=state.gid;if(!form||!box)return;
 const send=payload=>api('/api/guilds/'+gid+'/moduleaction/advancedcontests',{method:'POST',body:JSON.stringify(payload)});
 form.onsubmit=async e=>{e.preventDefault();const b=form.querySelector('[type=submit]');b.disabled=true;
  try{const r=await send({action:'create',prize:form.querySelector('#gwPrize').value,minutes:Number(form.querySelector('#gwLength').value)*Number(form.querySelector('#gwUnit').value),winners:Number(form.querySelector('#gwWinners').value||1),channel:form.querySelector('#gwChannel').value,role:form.querySelector('#gwRole').value,level:Number(form.querySelector('#gwLevel').value||0)});toast('Concours lancé : '+r.url);form.querySelector('#gwPrize').value='';advLoadGiveaways();}catch(err){toast(err.message);}finally{b.disabled=false;}};
 box.onclick=async e=>{const b=e.target.closest('[data-gw]');if(!b)return;const action=b.dataset.gw;
  if(!confirm(action==='end'?'Tirer les gagnants maintenant ?':action==='cancel'?'Annuler ce concours ? Personne ne gagnera.':'Refaire le tirage ? Les gagnants précédents seront écartés.'))return;
  b.disabled=true;try{const r=await send({action,id:b.dataset.id});toast(action==='cancel'?'Concours annulé.':(r.winners?.length||0)+' gagnant(s) tiré(s) au sort.');advLoadGiveaways();}catch(err){toast(err.message);b.disabled=false;}};
 advLoadGiveaways();
}
async function advLoadEvents(){
 const box=document.querySelector('#advEvents'),gid=state.gid;if(!box)return;
 try{const list=await api('/api/guilds/'+gid+'/extra/events');if(!box.isConnected||gid!==state.gid)return;
  box.innerHTML='<h3>Inscriptions</h3>'+(list.length?list.map(x=>'<div class="listrow"><span>'+esc(x.title)+'<br><small>'+esc(new Date(x.startAt).toLocaleString('fr-FR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}))+(x.published?'':' · panneau non publié')+(x.native?' · événement Discord':'')+'</small></span><small>✅ '+esc(x.going)+' · 🤔 '+esc(x.maybe)+'</small></div>').join(''):'<p class="help">Ajoute un événement puis enregistre.</p>');
 }catch(e){if(box.isConnected)box.innerHTML='<h3>Inscriptions</h3><p class="help">'+esc(e.message)+'</p>';}
}
async function advLoadSuggestions(){
 const box=document.querySelector('#advSuggestions'),gid=state.gid;if(!box)return;
 const labels={pending:'En attente',review:'À l’étude',accepted:'Acceptées',rejected:'Refusées',done:'Réalisées'};
 try{const d=await api('/api/guilds/'+gid+'/extra/suggestions');if(!box.isConnected||gid!==state.gid)return;
  box.innerHTML='<h3>Suggestions</h3>'+Object.entries(labels).map(([k,l])=>'<div class="listrow"><span>'+esc(l)+'</span><strong>'+esc(d.counts[k]||0)+'</strong></div>').join('')+(d.top.length?'<h3>Les plus soutenues</h3>'+d.top.map(x=>'<div class="listrow"><span>n° '+esc(x.n)+' · '+esc(x.text)+'</span><small>👍 '+esc(x.up)+' · 👎 '+esc(x.down)+'</small></div>').join(''):'');
 }catch(e){if(box.isConnected)box.innerHTML='<h3>Suggestions</h3><p class="help">'+esc(e.message)+'</p>';}
}
function advShowRestore(r){
 const box=document.querySelector('#advRestoreResult');if(!box)return;
 const name=k=>esc((typeof modules!=='undefined'&&modules[k]?.name)||k);
 box.innerHTML='<p class="help">'+esc(r.restored.length)+' module(s) restauré(s).</p>'+(r.failed.length?'<h3>Non restaurés</h3>'+r.failed.map(f=>'<div class="listrow"><span>'+name(f.key)+'<br><small>'+esc(f.reason)+'</small></span></div>').join(''):'');
}
async function advRestore(payload){
 if(!confirm('Restaurer ces réglages ? Les réglages actuels des modules concernés seront remplacés.'))return;
 try{const r=await api('/api/guilds/'+state.gid+'/moduleaction/backups',{method:'POST',body:JSON.stringify({action:'restore',...payload})});toast(r.restored.length+' module(s) restauré(s)'+(r.failed.length?', '+r.failed.length+' non restauré(s)':'')+'.');advShowRestore(r);try{const fresh=await api('/api/guilds/'+state.gid);state.config=fresh.config;}catch{}}
 catch(err){toast(err.message);}
}
async function advLoadBackups(){
 const box=document.querySelector('#advBackups'),gid=state.gid;if(!box)return;
 try{const list=await api('/api/guilds/'+gid+'/extra/snapshots');if(!box.isConnected||gid!==state.gid)return;
  box.innerHTML='<h3>Sauvegardes automatiques</h3>'+(list.length?list.map(x=>'<div class="listrow adv-gw"><span>'+esc(new Date(x.date+'T12:00:00Z').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}))+'<br><small>'+esc(x.modules)+' module(s)</small></span><span class="adv-gw__tools"><button type="button" data-snap-get="'+esc(x.date)+'">Télécharger</button><button type="button" data-snap-restore="'+esc(x.date)+'">Restaurer</button></span></div>').join(''):'<p class="help">Aucune sauvegarde pour l’instant. Active le module : la première sera faite dans la minute.</p>');
 }catch(e){if(box.isConnected)box.innerHTML='<h3>Sauvegardes automatiques</h3><p class="help">'+esc(e.message)+'</p>';}
}
function advWireBackups(){
 const box=document.querySelector('#advBackups'),file=document.querySelector('#advRestoreFile');if(!box||!file)return;
 box.onclick=async e=>{const get=e.target.closest('[data-snap-get]'),res=e.target.closest('[data-snap-restore]');
  if(get){try{const data=await api('/api/guilds/'+state.gid+'/extra/snapshots?date='+encodeURIComponent(get.dataset.snapGet));download('opale-reglages-'+get.dataset.snapGet+'.json',data);}catch(err){toast(err.message);}}
  if(res)await advRestore({date:res.dataset.snapRestore});};
 file.onchange=async()=>{const f=file.files?.[0];if(!f)return;if(f.size>4*1024*1024){toast('Fichier trop lourd.');return;}let data;try{data=JSON.parse(await f.text());}catch{toast('Ce fichier n’est pas une sauvegarde valide.');return;}await advRestore({data});file.value='';};
 advLoadBackups();
}
function advWireBotProfile(){
 const form=document.querySelector('#advBotProfile'),gid=state.gid;if(!form)return;
 const read=input=>new Promise((ok,ko)=>{const f=input.files?.[0];if(!f)return ok('');if(f.size>2*1024*1024)return ko(new Error('Image trop lourde : 2 Mo au maximum.'));const r=new FileReader();r.onload=()=>ok(String(r.result));r.onerror=()=>ko(new Error('Lecture du fichier impossible.'));r.readAsDataURL(f);});
 form.onsubmit=async e=>{e.preventDefault();const b=form.querySelector('[type=submit]');b.disabled=true;
  try{const payload={avatar:await read(form.querySelector('#bpAvatar')),banner:await read(form.querySelector('#bpBanner')),resetAvatar:form.querySelector('#bpResetAvatar').checked,resetBanner:form.querySelector('#bpResetBanner').checked};
   if(!confirm('Appliquer ce profil à Opale sur ce serveur ?'))return;const r=await api('/api/guilds/'+gid+'/moduleaction/botprofile',{method:'POST',body:JSON.stringify(payload)});toast(r.message);form.reset();}
  catch(err){toast(err.message);}finally{b.disabled=false;}};
}
async function advLoadModmail(){
 const box=document.querySelector('#advModmail'),gid=state.gid;if(!box)return;
 try{const d=await api('/api/guilds/'+gid+'/extra/modmail');if(!box.isConnected||gid!==state.gid)return;
  box.innerHTML='<h3>Conversations ouvertes</h3>'+(d.open.length?d.open.map(x=>'<div class="listrow"><span>'+esc(x.name||x.user)+'</span><small>'+esc(new Date(x.openedAt).toLocaleDateString('fr-FR'))+'</small></div>').join(''):'<p class="help">Aucune conversation en cours.</p>')+'<h3>Membres bloqués</h3>'+(d.blocked.length?d.blocked.map(x=>'<div class="listrow"><span>'+esc(x.name||x.user)+'<br><small>'+esc(x.user)+'</small></span><button type="button" data-unblock="'+esc(x.user)+'">Débloquer</button></div>').join(''):'<p class="help">Personne n’est bloqué.</p>');
  box.onclick=async e=>{const b=e.target.closest('[data-unblock]');if(!b||!confirm('Débloquer ce membre ? Il pourra de nouveau écrire à l’équipe.'))return;try{await api('/api/guilds/'+gid+'/moduleaction/modmail',{method:'POST',body:JSON.stringify({action:'unblock',user:b.dataset.unblock})});toast('Membre débloqué.');advLoadModmail();}catch(err){toast(err.message);}};
 }catch(e){if(box.isConnected)box.innerHTML='<h3>Conversations</h3><p class="help">'+esc(e.message)+'</p>';}
}
async function advLoadShop(){
 const box=document.querySelector('#advShop'),gid=state.gid;if(!box)return;
 try{const d=await api('/api/guilds/'+gid+'/extra/shop');if(!box.isConnected||gid!==state.gid)return;
  box.innerHTML='<h3>Ventes</h3>'+(d.items.length?d.items.map(x=>'<div class="listrow"><span>'+esc(x.name)+'</span><strong>'+esc(x.sold)+(x.stock?' / '+esc(x.stock):'')+'</strong></div>').join(''):'<p class="help">Ajoute un objet puis enregistre.</p>');
 }catch(e){if(box.isConnected)box.innerHTML='<h3>Ventes</h3><p class="help">'+esc(e.message)+'</p>';}
}
async function advLoadRaid(){
 const box=document.querySelector('#advRaid'),gid=state.gid;if(!box)return;
 const act=async action=>{if(action==='on'&&!confirm('Activer le mode raid maintenant ? L’action choisie s’appliquera aux comptes qui arrivent.'))return;try{await api('/api/guilds/'+gid+'/moduleaction/antiraid',{method:'POST',body:JSON.stringify({action})});toast(action==='on'?'Mode raid activé.':'Mode raid terminé.');advLoadRaid();}catch(e){toast(e.message);}};
 try{const d=await api('/api/guilds/'+gid+'/extra/antiraid');if(!box.isConnected||gid!==state.gid)return;
  box.innerHTML='<h3>Mode raid</h3><div class="listrow"><span>État</span><span class="tag '+(d.active?'':'pending')+'">'+(d.active?'En cours':'Inactif')+'</span></div>'+(d.active?'<div class="listrow"><span>Fin prévue</span><span>'+esc(new Date(d.until).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}))+'</span></div><div class="listrow"><span>Comptes traités</span><strong>'+esc(d.handled)+'</strong></div>':'')+'<div class="actions"><button type="button" data-raid="'+(d.active?'off':'on')+'">'+(d.active?'Terminer le mode raid':'Activer le mode raid')+'</button></div><p class="help">Sur Discord, l’équipe peut aussi utiliser <code>/raid</code>.</p>';
  box.querySelector('[data-raid]').onclick=e=>act(e.currentTarget.dataset.raid);
 }catch(e){if(box.isConnected)box.innerHTML='<h3>Mode raid</h3><p class="help">'+esc(e.message)+'</p>';}
}
async function advLoadTemp(){
 const box=document.querySelector('#advTemp'),form=document.querySelector('#advTempForm'),gid=state.gid;if(!box)return;
 const roles=(state.roles||[]).filter(r=>r.id!==gid&&!r.managed);
 const sel=form.querySelector('#advTempRole');if(!sel.options.length)sel.innerHTML=roles.map(r=>'<option value="'+esc(r.id)+'">'+esc(r.name)+'</option>').join('');
 const send=async payload=>{await api('/api/guilds/'+gid+'/moduleaction/temproles',{method:'POST',body:JSON.stringify(payload)});advLoadTemp();};
 form.onsubmit=async e=>{e.preventDefault();try{await send({action:'give',user:form.querySelector('#advTempUser').value.trim(),role:sel.value,duration:form.querySelector('#advTempDur').value,reason:form.querySelector('#advTempWhy').value});toast('Rôle donné.');}catch(err){toast(err.message);}};
 try{const list=await api('/api/guilds/'+gid+'/extra/temproles');if(!box.isConnected||gid!==state.gid)return;
  box.innerHTML='<h3>En cours</h3>'+(list.length?list.map(x=>'<div class="listrow"><span>'+esc(x.name||x.user)+'<br><small>'+esc(x.roleName||x.role)+' · fin '+esc(new Date(x.due).toLocaleString('fr-FR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}))+'</small></span><button type="button" data-u="'+esc(x.user)+'" data-r="'+esc(x.role)+'">Retirer</button></div>').join(''):'<p class="help">Aucun rôle temporaire en cours.</p>');
  box.onclick=async e=>{const b=e.target.closest('button[data-u]');if(!b||!confirm('Retirer ce rôle maintenant ?'))return;try{await send({action:'remove',user:b.dataset.u,role:b.dataset.r});toast('Rôle retiré.');}catch(err){toast(err.message);}};
 }catch(e){if(box.isConnected)box.innerHTML='<h3>En cours</h3><p class="help">'+esc(e.message)+'</p>';}
}
function advBars(values,labels,cls){const max=Math.max(1,...values),w=300/values.length;return '<svg class="adv-chart '+(cls||'')+'" viewBox="0 0 300 90" preserveAspectRatio="none" role="img" aria-label="Graphique">'+values.map((v,i)=>{const h=Math.max(v?2:0,Math.round(v/max*84));return '<rect x="'+(i*w+w*0.12).toFixed(2)+'" y="'+(88-h)+'" width="'+(w*0.76).toFixed(2)+'" height="'+h+'" rx="1.5"><title>'+esc(labels[i])+' : '+esc(v)+'</title></rect>';}).join('')+'</svg>';}
async function advLoadStats(){
 const box=document.querySelector('#advStats'),gid=state.gid;if(!box)return;const n=x=>Number(x||0).toLocaleString('fr-FR');
 try{const d=await api('/api/guilds/'+gid+'/extra/statistics');if(!box.isConnected||gid!==state.gid)return;
  if(!d.days.length){box.innerHTML='<h3>Activité</h3><p class="help">Les chiffres apparaissent dès les premiers messages après l’activation.</p>';return;}
  const days=[...d.days].reverse(),fmt=s=>{const [y,m,j]=s.split('-');return j+'/'+m;},tot=k=>d.days.slice(0,7).reduce((a,x)=>a+x[k],0),today=d.days[0];
  const list=(rows,prefix)=>rows.length?rows.map((x,i)=>'<div class="listrow"><span>'+(i+1)+'. '+esc(x.name?prefix+x.name:x.id)+'</span><small>'+esc(n(x.n))+'</small></div>').join(''):'<p class="help">Pas encore de messages.</p>';
  box.innerHTML='<h3>Aujourd’hui</h3><div class="listrow"><span>Messages</span><b>'+esc(n(today.messages))+'</b></div><div class="listrow"><span>Membres actifs</span><b>'+esc(n(today.active))+'</b></div><div class="listrow"><span>Arrivées · départs</span><small>+'+esc(n(today.joins))+' · −'+esc(n(today.departures))+'</small></div>'
   +'<h3>Messages, '+days.length+' derniers jours</h3>'+advBars(days.map(x=>x.messages),days.map(x=>fmt(x.date)))+'<div class="adv-chart-axis"><small>'+esc(fmt(days[0].date))+'</small><small>'+esc(fmt(days.at(-1).date))+'</small></div>'
   +'<h3>Arrivées et départs</h3>'+advBars(days.map(x=>x.joins),days.map(x=>fmt(x.date)+' arrivées'))+advBars(days.map(x=>x.departures),days.map(x=>fmt(x.date)+' départs'),'adv-chart-alt')+'<p class="help">7 derniers jours : '+esc(n(tot('messages')))+' messages, +'+esc(n(tot('joins')))+' arrivées, −'+esc(n(tot('departures')))+' départs.</p>'
   +'<h3>Heures de pointe ('+esc(d.tz)+')</h3>'+advBars(d.hours,d.hours.map((_,i)=>i+' h'))+'<div class="adv-chart-axis"><small>0 h</small><small>12 h</small><small>23 h</small></div>'
   +'<h3>Salons les plus actifs (7 jours)</h3>'+list(d.channels7,'#')
   +(d.members30?'<h3>Membres les plus actifs (30 jours)</h3>'+list(d.members30,'@'):'');
 }catch(e){if(box.isConnected)box.innerHTML='<h3>Activité</h3><p class="help">'+esc(e.message)+'</p>';}
}
async function advLoadTourney(){
 const box=document.querySelector('#advTourney'),gid=state.gid;if(!box)return;
 const send=async(payload,ok)=>{try{await api('/api/guilds/'+gid+'/moduleaction/tournaments',{method:'POST',body:JSON.stringify(payload)});if(ok)toast(ok);advLoadTourney();}catch(err){toast(err.message);}};
 try{const d=await api('/api/guilds/'+gid+'/extra/tournaments');if(!box.isConnected||gid!==state.gid)return;
  if(d.status==='none'){box.innerHTML='<h3>Tournoi</h3><p class="help">Donne un nom et une date au tournoi, enregistre, puis publie le panneau d’inscription.</p>';return;}
  const label={open:'Inscriptions ouvertes',running:'En cours',done:'Terminé',cancelled:'Annulé'}[d.status]||d.status;
  let html='<h3>Tournoi · '+esc(label)+'</h3>'+(d.winner?'<p>🥇 '+esc(d.winner)+'</p>':'');
  if(d.status==='open')html+='<p class="help">'+esc(d.users.length)+' inscrit'+(d.users.length>1?'s':'')+(d.published?'':' · panneau pas encore publié')+'</p>'+d.users.map(x=>'<div class="listrow"><span>'+esc(x.name||x.id)+'</span>'+(x.checked?'<small>✅ présent</small>':'')+'</div>').join('')+'<div class="actions"><button type="button" data-t="start">Lancer le tournoi</button><button type="button" class="danger" data-t="cancel">Annuler</button></div>';
  for(const r of d.rounds){html+='<h3>'+esc(r.name)+'</h3>'+r.matches.map(m=>{const n=(u,x)=>u?esc(x||u):'…';if(!(m.a&&m.b))return d.rounds.indexOf(r)===0?'<div class="listrow"><span>'+n(m.a||m.b,m.an||m.bn)+' <small>exempté</small></span></div>':'<div class="listrow"><span>'+n(m.a,m.an)+' contre '+n(m.b,m.bn)+'</span></div>';if(m.w)return '<div class="listrow"><span>'+(m.w===m.a?'<b>'+n(m.a,m.an)+'</b>':n(m.a,m.an))+' contre '+(m.w===m.b?'<b>'+n(m.b,m.bn)+'</b>':n(m.b,m.bn))+'</span><small>✅</small></div>';return '<div class="listrow"><span>'+n(m.a,m.an)+' contre '+n(m.b,m.bn)+'</span></div><div class="actions"><button type="button" data-win="'+esc(m.a)+'">'+n(m.a,m.an)+' gagne</button><button type="button" data-win="'+esc(m.b)+'">'+n(m.b,m.bn)+' gagne</button></div>';}).join('');}
  if(d.status==='running')html+='<div class="actions"><button type="button" class="danger" data-t="cancel">Annuler le tournoi</button></div>';
  if(['done','cancelled'].includes(d.status))html+='<p class="help">Pour en organiser un nouveau, change le nom ou la date et enregistre, ou efface celui-ci.</p><div class="actions"><button type="button" class="danger" data-t="reset">Effacer ce tournoi</button></div>';
  box.innerHTML=html;
  box.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.win){if(confirm('Confirmer la victoire de '+b.textContent.replace(/ gagne$/,'')+' ?'))send({action:'win',user:b.dataset.win},'Résultat enregistré.');return;}
   const t=b.dataset.t;if(t==='start'&&confirm('Lancer le tournoi maintenant ? Les inscriptions seront fermées et le tableau tiré au sort.'))send({action:'start'},'Tournoi lancé.');
   if(t==='cancel'&&confirm('Annuler le tournoi ?'))send({action:'cancel'},'Tournoi annulé.');
   if(t==='reset'&&confirm('Effacer les inscriptions et le tableau de ce tournoi ?'))send({action:'reset',confirm:true},'Tournoi effacé.');};
 }catch(e){if(box.isConnected)box.innerHTML='<h3>Tournoi</h3><p class="help">'+esc(e.message)+'</p>';}
}
async function advLoadCounting(){
 const box=document.querySelector('#advCounting'),gid=state.gid;if(!box)return;const n=x=>Number(x).toLocaleString('fr-FR');
 try{const d=await api('/api/guilds/'+gid+'/extra/counting');if(!box.isConnected||gid!==state.gid)return;
  box.innerHTML='<h3>Partie en cours</h3><div class="listrow"><span>Prochain nombre</span><b>'+esc(n(d.next))+'</b></div><div class="listrow"><span>Record</span><b>'+esc(n(d.record))+'</b></div><div class="listrow"><span>Nombres justes · erreurs</span><small>'+esc(n(d.total))+' · '+esc(n(d.fails))+'</small></div>'+(d.maxSaves?'<div class="listrow"><span>Protections</span><small>'+esc(d.saves)+' / '+esc(d.maxSaves)+'</small></div>':'')+(d.top.length?'<h3>Meilleurs compteurs</h3>'+d.top.map((x,i)=>'<div class="listrow"><span>'+(i+1)+'. '+esc(x.name||'Membre')+'</span><small>'+esc(n(x.ok))+' justes'+(x.ko?' · '+esc(x.ko)+' erreurs':'')+'</small></div>').join(''):'');
 }catch(e){if(box.isConnected)box.innerHTML='<h3>Partie en cours</h3><p class="help">'+esc(e.message)+'</p>';}
}
async function advLoadBirthdays(){
 const box=document.querySelector('#advBirthdays'),gid=state.gid;if(!box)return;
 const months=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'],fmt=d=>{const [m,j]=d.split('-').map(Number);return j+' '+months[m-1];};
 try{const d=await api('/api/guilds/'+gid+'/extra/birthdays');if(!box.isConnected||gid!==state.gid)return;
  box.innerHTML='<h3>Prochains anniversaires</h3>'+(d.upcoming.length?d.upcoming.map(x=>'<div class="listrow"><span>'+esc(x.name||'Membre')+'<br><small>'+esc(x.user)+'</small></span><small>'+esc(fmt(x.date))+(x.age?' · '+esc(x.age)+' ans':'')+' · '+(x.days===0?'aujourd’hui 🎉':x.days===1?'demain':'dans '+esc(x.days)+' j')+'</small></div>').join('')+'<p class="help">'+esc(d.total)+' anniversaire'+(d.total>1?'s':'')+' enregistré'+(d.total>1?'s':'')+'.</p>':'<p class="help">Aucun anniversaire enregistré pour l’instant.</p>');
 }catch(e){if(box.isConnected)box.innerHTML='<h3>Prochains anniversaires</h3><p class="help">'+esc(e.message)+'</p>';}
}
function advWireBirthdays(){
 const form=document.querySelector('#advBdayForm'),gid=state.gid;if(!form)return;
 form.onsubmit=async e=>{e.preventDefault();const action=e.submitter?.dataset.bday||'set',user=form.querySelector('#advBdayUser').value.trim(),date=form.querySelector('#advBdayDate').value.trim();
  if(action==='delete'&&!confirm('Effacer l’anniversaire du membre '+user+' ?'))return;
  try{await api('/api/guilds/'+gid+'/moduleaction/birthdays',{method:'POST',body:JSON.stringify({action,user,date})});toast(action==='delete'?'Anniversaire effacé.':'Anniversaire enregistré.');advLoadBirthdays();}catch(err){toast(err.message);}};
}
async function advLoadInvites(){
 const box=document.querySelector('#advInvites'),gid=state.gid;if(!box)return;
 try{const d=await api('/api/guilds/'+gid+'/extra/invites');if(!box.isConnected||gid!==state.gid)return;
  const warn=[!d.memberEvents&&'Intention Server Members désactivée sur Hostinger.',!d.manageGuild&&'Opale n’a pas la permission « Gérer le serveur ».',d.memberEvents&&d.manageGuild&&!d.tracking&&'Suivi en cours de démarrage (une minute au plus après l’activation).'].filter(Boolean);
  box.innerHTML='<h3>Classement</h3>'+warn.map(x=>'<p class="help">⚠️ '+esc(x)+'</p>').join('')+(d.top.length?d.top.map(r=>'<div class="listrow"><span>'+esc(r.rank)+'. '+esc(r.name||'Membre')+'<br><small>'+esc(r.user)+'</small></span><small><b>'+esc(r.total)+'</b> · '+esc(r.regular)+' valides · '+esc(r.left)+' partis'+(r.fake?' · '+esc(r.fake)+' faux':'')+(r.bonus?' · '+(r.bonus>0?'+':'')+esc(r.bonus)+' bonus':'')+'</small></div>').join('')+'<p class="help">'+esc(d.inviters)+' parrain'+(d.inviters>1?'s':'')+'. Sur Discord : <code>!topinvitations</code>.</p>':'<p class="help">Aucune invitation comptée pour l’instant.</p>')+(d.vanity?'<p class="help">Lien personnalisé reconnu : discord.gg/'+esc(d.vanity)+'</p>':'');
 }catch(e){if(box.isConnected)box.innerHTML='<h3>Classement</h3><p class="help">'+esc(e.message)+'</p>';}
}
function advWireInvites(){
 const form=document.querySelector('#advInvBonus'),gid=state.gid;if(!form)return;
 const send=async payload=>{const r=await api('/api/guilds/'+gid+'/moduleaction/invites',{method:'POST',body:JSON.stringify(payload)});advLoadInvites();return r;};
 form.onsubmit=async e=>{e.preventDefault();const action=e.submitter?.dataset.inv||'bonus',user=form.querySelector('#advInvUser').value.trim(),amount=Number(form.querySelector('#advInvAmount').value||0);
  if(action==='reset'&&!confirm('Remettre à zéro les invitations du membre '+user+' ?'))return;
  try{const r=await send({action,user,amount});toast(action==='reset'?'Invitations remises à zéro.':'Total du membre : '+r.total+' (bonus '+(r.bonus>0?'+':'')+r.bonus+').');}catch(err){toast(err.message);}};
 form.querySelector('#advInvResetAll').onclick=async()=>{if(!confirm('Effacer les invitations de TOUS les membres ? Cette action est définitive.'))return;if(!confirm('Dernière confirmation : tout le classement et l’historique des parrains seront effacés.'))return;try{const r=await send({action:'resetall',confirm:true});toast(r.removed+' parrain'+(r.removed>1?'s':'')+' effacé'+(r.removed>1?'s':'')+'.');}catch(err){toast(err.message);}};
}
async function advLoadLevels(){
 const box=document.querySelector('#advLevels'),gid=state.gid;if(!box)return;
 try{const d=await api('/api/guilds/'+gid+'/extra/levels');if(!box.isConnected||gid!==state.gid)return;
  box.innerHTML='<h3>Classement</h3>'+(d.top.length?d.top.map(r=>'<div class="listrow"><span>'+esc(r.rank)+'. '+esc(r.name||'Membre')+'<br><small>'+esc(r.user)+'</small></span><small>Niveau '+esc(r.level)+' · '+esc(Number(r.xp).toLocaleString('fr-FR'))+' XP</small></div>').join('')+'<p class="help">'+esc(d.total)+' membre'+(d.total>1?'s':'')+' au classement. Sur Discord : <code>/classement</code>.</p>':'<p class="help">Aucun XP enregistré pour l’instant.</p>');
 }catch(e){if(box.isConnected)box.innerHTML='<h3>Classement</h3><p class="help">'+esc(e.message)+'</p>';}
}
function advWireXp(){
 const form=document.querySelector('#advXp'),gid=state.gid;if(!form)return;
 const send=async payload=>{const r=await api('/api/guilds/'+gid+'/moduleaction/levels',{method:'POST',body:JSON.stringify(payload)});advLoadLevels();return r;};
 form.onsubmit=async e=>{e.preventDefault();const action=e.submitter?.dataset.xp||'add',user=form.querySelector('#advXpUser').value.trim(),amount=Number(form.querySelector('#advXpAmount').value||0);
  if(action==='reset'&&!confirm('Remettre à zéro l’XP du membre '+user+' ?'))return;
  try{const r=await send({action,user,amount});toast('XP du membre : '+Number(r.before).toLocaleString('fr-FR')+' → '+Number(r.xp).toLocaleString('fr-FR')+' (niveau '+r.level+').');}catch(err){toast(err.message);}};
 form.querySelector('#advXpResetAll').onclick=async()=>{if(!confirm('Remettre à zéro l’XP de TOUS les membres du serveur ? Cette action est définitive.'))return;if(!confirm('Dernière confirmation : tout le classement sera effacé.'))return;try{await send({action:'resetall',confirm:true});toast('Classement remis à zéro.');}catch(err){toast(err.message);}};
}
