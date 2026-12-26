import { AyudaTraducida } from '../ayuda';
import { Lengua } from '../lengua';

const FRANCES: Lengua = {
  vacias:
    'le la les l un une des du de d au aux et ou ni je j me m mon ma mes moi tu te vous vos votre nous nos notre il elle ils elles on ce c cet cette ces ca cela qui que qu quoi quel quelle quels quelles est sont suis ai a as avez avons ont etre avoir fait faire faut ' +
    'comment ou quand pourquoi pour par sur sous dans en avec sans ne n pas y se s si tres trop bien aussi veux voudrais peux puis peut dois besoin bonjour merci svp plait tout tous toute toutes page site web appli systeme aujourd hui deja',
  giros: [
    // "¿Quién ganó el partido?" no es una pregunta sobre las ventas.
    [/\bqui a gagne\b/g, ' autrechose '],
    [/\b(n (ai|avons|y a|a) plus|il n y a plus|y a plus|plus de stock|en rupture|rupture de stock|il ne (me |nous )?reste plus|epuisee?s?|je suis a court)\b/g, ' agotado '],
    [/\b((j ai )?oublie|ne me souviens (plus|pas)|me rappelle (plus|pas)|perdu (mon|le) mot)\b/g, ' olvidada '],
    [/\b((le |la |les )?plus (vendue?s?|commandee?s?|demandee?s?)|se vend(ent)? le (plus|mieux))\b/g, ' masvendida '],
    [/\b(ne (marche|fonctionne|charge|s ouvre) (pas|plus)|(marche|fonctionne|charge) (pas|plus))\b/g, ' nofunciona '],
    [/\b(revenir en arriere|retour en arriere|comme avant)\b/g, ' deshacer '],
    [/\bmots? de passe\b/g, ' motdepasse '],
    [/\bse connecter\b|\bme connecter\b/g, ' connexion '],
    [/\bdemi kilo\b/g, ' taille '],
  ],
  comidas:
    'glace glaces parfum parfums gout gouts produit produits dessert desserts gateau gateaux cornet cornets sauce chocolat citron fraise vanille confiture lait creme cremes tramontana stracciatella menthe banane ananas passion fruit fruits ' +
    'mascarpone rouges coco pistache amande amandes noir blanc peche orange raisin cerise noix framboise tiramisu article articles sorbet sorbets',
  iguales: {
    image: 'photo', images: 'photo', photos: 'photo', photographie: 'photo', cliche: 'photo',
    cout: 'prix', coute: 'prix', combien: 'prix', tarif: 'prix', tarifs: 'prix', montant: 'prix',
    effacer: 'supprimer', enlever: 'supprimer', retirer: 'supprimer', supprime: 'supprimer', efface: 'supprimer',
    modifier: 'changer', editer: 'changer', actualiser: 'changer', change: 'changer', modifie: 'changer',
    creer: 'ajouter', nouveau: 'ajouter', nouvelle: 'ajouter', nouveaux: 'ajouter', mettre: 'ajouter', mets: 'ajouter', telecharger: 'telecharger',
    livrer: 'livraison', livreur: 'livraison', livraisons: 'livraison', envoi: 'livraison',
    portable: 'telephone', mobile: 'telephone', tel: 'telephone', numero: 'telephone',
    carte: 'payer', paiement: 'payer', paiements: 'payer', encaisser: 'payer', especes: 'payer', virement: 'payer', paye: 'payer',
    heure: 'horaires', heures: 'horaires', horaire: 'horaires', ferme: 'horaires', fermes: 'horaires', fermer: 'horaires', ferie: 'horaires', ouvre: 'horaires',
    vendu: 'vendre', vendus: 'vendre', ventes: 'vendre', vente: 'vendre', visiteurs: 'visites', visite: 'visites', gens: 'visites', stats: 'statistiques',
    mdp: 'motdepasse', copie: 'sauvegarde', backup: 'sauvegarde', url: 'lien', adresse: 'adresse',
    pot: 'taille', pots: 'taille', tailles: 'taille', kilo: 'taille', kilos: 'taille', poids: 'taille', grammes: 'taille', quart: 'taille', format: 'taille', formats: 'taille',
    couleurs: 'couleur', bleu: 'couleur', rouge: 'couleur', vert: 'couleur',
    lettres: 'texte', textes: 'texte', caracteres: 'texte', grand: 'grande', plusgrand: 'grande',
    casse: 'nofunciona', panne: 'nofunciona', erreur: 'nofunciona', bug: 'nofunciona', plante: 'nofunciona', trompe: 'deshacer', annuler: 'annuler', annule: 'annuler', annulee: 'annuler',
    ecrire: 'message', repondre: 'message', contacter: 'message', parler: 'message', icone: 'favicon', langues: 'langue', cacher: 'masquer',
  },
  terminaciones: /(ations|ation|ements|ement|er|ez|ees|ee|es|ir|ant)$/,
  finales: /(es|s|e)$/,
  comunes: 'changer corriger boutique magasin client clients ancien vieux',
};

export default {
  lengua: FRANCES,
  temas: {
    'ver-pedidos': {
      titulo: 'Voir les commandes',
      pasos: ['Touchez « Commandes » dans le menu du haut.', 'Les commandes sont l’une sous l’autre. Pour chacune, vous voyez le contenu, le total, s’il s’agit d’un retrait ou d’une livraison, et le téléphone.', 'Avec les boutons du haut (En attente, En préparation, Prête…), vous ne voyez que celles de cet état.'],
      nota: 'La commande est enregistrée ici même si le client n’envoie pas le message WhatsApp.',
      frases: ['ou voir les commandes', 'qu est ce qu on m a commande', 'comment savoir si une commande est arrivee', 'liste des nouvelles commandes', 'commandes du jour', 'je n ai pas recu le whatsapp de la commande', 'adresse du client', 'une commande est arrivee'],
    },
    'estado-pedido': {
      titulo: 'Marquer une commande comme prête ou livrée',
      pasos: ['Touchez « Commandes ».', 'Cherchez la commande et touchez la liste qui indique « En attente ».', 'Choisissez « En préparation », « Prête », « Livrée » ou « Annulée ». C’est enregistré tout seul.'],
      frases: ['changer l etat de la commande', 'marquer livree', 'marquer que c est pret', 'j ai deja livre la commande', 'annuler une commande', 'le client a annule', 'commande prete'],
    },
    'contestar-cliente': {
      titulo: 'Écrire au client qui a passé une commande',
      pasos: ['Touchez « Commandes ».', 'Sur la commande, touchez le bouton vert « WhatsApp ». La conversation avec ce client s’ouvre.'],
      frases: ['repondre au client', 'parler avec le client', 'envoyer un message au client', 'repondre a une commande', 'confirmer la commande au client', 'contacter un client'],
    },
    'borrar-pedido': {
      titulo: 'Supprimer une commande, ou en récupérer une',
      pasos: ['Touchez « Commandes ».', 'Sur la commande, touchez « Supprimer ». Elle va à la corbeille, elle n’est pas perdue.', 'Pour la récupérer, touchez « Corbeille » en haut (faites glisser les boutons) puis « Restaurer ».'],
      frases: ['supprimer une commande', 'effacer une commande de test', 'j ai supprime une commande par erreur', 'recuperer une commande', 'une commande a disparu', 'enlever les vieilles commandes'],
    },
    agotado: {
      titulo: 'Signaler un parfum épuisé ou presque',
      pasos: ['Touchez « Parfums ».', 'Cherchez le parfum et touchez « Épuisé ». On ne peut plus le commander dès cet instant.', 'S’il en reste peu, touchez la plus grande taille possible : « Jusqu’à ½ kg », par exemple. On ne pourra pas le choisir pour les pots plus grands.', 'Quand vous en avez à nouveau, touchez « En stock ».'],
      nota: 'La page ne déduit pas ce que vous vendez au comptoir : c’est vous qui prévenez, d’un geste.',
      frases: ['je n ai plus de chocolat', 'plus de citron', 'rupture de stock', 'epuise', 'il reste peu d un parfum', 'pas assez pour un kilo', 'il reste un demi bac', 'qu on ne puisse plus le commander', 'de nouveau disponible', 'de nouveau en stock', 'combien il reste de chaque parfum', 'stock faible'],
    },
    agregar: {
      titulo: 'Ajouter un nouveau parfum ou un dessert',
      pasos: ['Pour un parfum, touchez « Parfums » puis « + Ajouter un parfum ». Pour un dessert ou un gâteau, « Autres produits ».', 'Saisissez le nom. Dans « Catégorie », indiquez où le ranger : Crèmes, Chocolats, Sorbets aux fruits.', 'Pour un dessert, indiquez aussi le prix. Les parfums n’en ont pas : le prix dépend de la taille.', 'Si vous avez une photo, touchez « Choisir une photo ».', 'Touchez « Enregistrer ».'],
      frases: ['ajouter un parfum', 'nouveau parfum', 'vendre autre chose', 'ajouter un produit', 'ajouter un dessert', 'creer un parfum', 'mettre un gateau', 'faire une promotion', 'il manque un parfum'],
    },
    foto: {
      titulo: 'Ajouter ou changer la photo d’une glace',
      pasos: ['Touchez « Parfums », « Tailles » ou « Autres produits ».', 'Cherchez-le et touchez « Ajouter une photo » (pour les parfums, d’abord « Plus d’options »). S’il en a déjà une, le bouton indique « Changer la photo ».', 'Choisissez la photo sur votre téléphone. Elle est enregistrée toute seule et visible sur votre page.'],
      nota: 'Les photos sont plus belles à la lumière du jour, avec la glace en gros plan.',
      frases: ['envoyer une photo', 'changer la photo du parfum', 'ajouter une image', 'mettre des photos', 'retirer la photo', 'la photo est ratee', 'photo du pot'],
    },
    borrar: {
      titulo: 'Supprimer un parfum, ou en récupérer un',
      pasos: ['Touchez « Parfums ». Pour une taille ou un dessert, sa propre section.', 'Cherchez-le, touchez « Plus d’options » puis « Supprimer ». Il va à la corbeille, il n’est pas perdu.', 'Pour le récupérer, touchez « Corbeille » en haut puis « Restaurer ».'],
      nota: 'S’il est épuisé seulement pour aujourd’hui, préférez « Épuisé ». Si vous ne le faites plus pour l’instant, « Masquer ».',
      frases: ['supprimer un parfum', 'enlever un produit', 'retirer un parfum de la liste', 'j ai supprime quelque chose par erreur', 'recuperer un parfum supprime', 'corbeille', 'un parfum a disparu', 'masquer un parfum', 'on ne le fait plus', 'pour toujours'],
    },
    editar: {
      titulo: 'Corriger le nom ou la description d’un parfum',
      pasos: ['Touchez « Parfums ». Pour un dessert, « Autres produits ».', 'Cherchez-le, touchez « Plus d’options » puis « Modifier ».', 'Corrigez le nom, la description ou la catégorie.', 'Touchez « Enregistrer ».'],
      frases: ['changer le nom d un parfum', 'changer les ingredients', 'ajouter un ingredient', 'corriger la description', 'c est mal ecrit', 'modifier un parfum', 'changer de categorie'],
    },
    orden: {
      titulo: 'Choisir ce qui s’affiche en premier',
      pasos: ['Touchez « Parfums », « Tailles » ou « Autres produits ».', 'Avec les flèches ▲ et ▼, montez ou descendez chacun dans la liste.', 'Pour les tailles et les autres produits, « Mettre à la une » l’affiche sur l’accueil. Six au maximum.'],
      frases: ['changer l ordre de la liste', 'trier les parfums', 'mettre en premier', 'mettre un dessert a la une', 'afficher sur l accueil', 'monter dans la liste', 'ranger la liste'],
    },
    precio: {
      titulo: 'Changer un prix',
      pasos: ['Pour le quart, le demi ou le kilo, touchez « Tailles ». Pour un dessert, « Autres produits ».', 'Cherchez-le et touchez « Modifier ».', 'Saisissez le nouveau prix, seulement le nombre : 16000.', 'Touchez « Enregistrer ». Le changement est déjà visible sur votre page.'],
      nota: 'Le prix dépend de la taille, pas du parfum : changez-le une fois et il vaut pour tous.',
      frases: ['changer un prix', 'augmenter les prix', 'augmenter le prix du kilo', 'actualiser les prix', 'baisser le prix', 'combien ca coute', 'ou mettre le prix', 'le prix est faux', 'nouveau prix'],
    },
    tamanos: {
      titulo: 'Changer les tailles et le nombre de parfums',
      pasos: ['Touchez « Tailles ».', 'Touchez « Modifier » sur celle à changer, ou « + Ajouter une taille » pour une nouvelle.', 'Indiquez le poids en grammes (un demi-kilo, c’est 500) et le nombre de parfums possibles.', 'Touchez « Enregistrer ». Cela vaut pour tous les parfums.'],
      frases: ['ajouter une taille', 'vendre trois quarts', 'combien de parfums possibles', 'nombre de parfums par pot', 'changer le poids', 'maximum de parfums', 'ajouter un pot de deux kilos', 'permettre plus de parfums', 'nouvelle taille'],
    },
    horarios: {
      titulo: 'Changer les horaires',
      pasos: ['Touchez « Mon commerce » et descendez jusqu’à « Horaires ».', 'Corrigez les jours et les heures. Avec « + Ajouter un horaire », vous ajoutez une ligne.', 'Touchez « Enregistrer les modifications ».'],
      nota: 'Les horaires sont indicatifs : la page reçoit des commandes même quand vous êtes fermé.',
      frases: ['changer les horaires', 'a quelle heure j ouvre', 'ferme le lundi', 'ferme un jour ferie', 'je suis en vacances', 'jours d ouverture', 'on ferme plus tot'],
    },
    whatsapp: {
      titulo: 'Changer le WhatsApp qui reçoit les commandes',
      pasos: ['Touchez « Mon commerce ».', 'Dans « WhatsApp qui reçoit les commandes », saisissez le numéro sans espaces : 54 9, indicatif régional et numéro. Par exemple : 5491122334455.', 'Touchez « Enregistrer les modifications ».', 'Passez une commande de test pour vérifier qu’elle arrive.'],
      frases: ['changer whatsapp', 'j ai un autre whatsapp', 'j ai change de numero', 'les commandes vont a l ancien telephone', 'nouveau numero', 'les commandes arrivent sur un autre telephone'],
    },
    datos: {
      titulo: 'Changer le nom, l’adresse ou les réseaux',
      pasos: ['Touchez « Mon commerce ».', 'Dans « Coordonnées et contact », corrigez le nom, l’adresse, la ville, l’Instagram ou le Facebook.', 'Touchez « Enregistrer les modifications ».'],
      frases: ['changer l adresse', 'nous avons demenage', 'mettre instagram', 'ajouter facebook', 'changer le nom de la boutique', 'la carte google est fausse', 'google maps', 'reseaux sociaux', 'ou nous trouver'],
    },
    portada: {
      titulo: 'Changer la grande photo d’accueil',
      pasos: ['Touchez « Mon commerce » et descendez jusqu’à « Grande photo d’accueil ».', 'Touchez « Ajouter une photo » ou « Changer la photo » et choisissez-en une.', 'Touchez « Enregistrer les modifications ».'],
      frases: ['grande photo d accueil', 'photo de la boutique', 'photo de couverture', 'photo principale', 'photo de la devanture', 'photo de la page d accueil'],
    },
    logo: {
      titulo: 'Mettre votre logo et l’icône de l’onglet',
      pasos: ['Touchez « Mon commerce » et descendez jusqu’à « Logo ».', 'Touchez « Envoyer une image » et choisissez votre logo.', 'Plus bas, dans « Icône de l’onglet », vous pouvez choisir une autre petite image pour le navigateur.', 'Touchez « Enregistrer les modifications ».'],
      frases: ['changer logo', 'mettre mon logo', 'favicon', 'icone de l onglet', 'icone du navigateur', 'ma marque'],
    },
    textos: {
      titulo: 'Changer les textes de la page',
      pasos: ['Touchez « Mon commerce » et descendez jusqu’à « Textes de ma page ».', 'Écrivez la phrase principale, la présentation ou le texte à changer.', 'Touchez « Enregistrer les modifications ».'],
      nota: 'Si un texte est vide, celui suggéré en gris est utilisé.',
      frases: ['changer les textes', 'changer la phrase principale', 'slogan', 'presentation du commerce', 'titre de la page', 'ecrire qui nous sommes', 'texte de bienvenue', 'questions frequentes'],
    },
    'mostrar-precios': {
      titulo: 'Afficher ou masquer tous les prix',
      pasos: ['Touchez « Mon commerce » et descendez jusqu’à « Prix ».', 'Activez ou désactivez « Afficher les prix sur ma page ». C’est aussi là que se choisit la devise.', 'Touchez « Enregistrer les modifications ».'],
      frases: ['masquer les prix', 'ne pas afficher les prix', 'cacher tous les prix', 'changer la devise', 'prix en dollars'],
    },
    idioma: {
      titulo: 'Changer la langue de votre page',
      pasos: ['Touchez « Langue ».', 'Touchez celle que vous voulez. Tout change aussitôt, dans votre panneau et sur la page que voient vos clients.', 'En dessous, vous verrez ce qui est resté tel que vous l’avez écrit, si vous voulez le changer.'],
      frases: ['changer la langue', 'mettre la page en espagnol', 'anglais', 'francais', 'portugais', 'traduire la page', 'clients etrangers', 'touristes'],
    },
    colores: {
      titulo: 'Changer les couleurs ou le fond',
      pasos: ['Touchez « Apparence ».', 'Choisissez une couleur de fond, ou une image. La couleur des boutons est plus bas.', 'Regardez le résultat dans l’aperçu.', 'Touchez « Enregistrer l’apparence ».'],
      frases: ['changer couleur', 'couleur de fond', 'changer le fond', 'image de fond', 'couleur des boutons', 'je n aime pas les couleurs', 'changer le design'],
    },
    resumen: {
      titulo: 'Voir combien vous vendez et qui visite',
      pasos: ['Touchez « Résumé ».', 'En haut, choisissez 7, 15 ou 30 jours.', 'Vous voyez les visites, les commandes et ce qui est le plus commandé.', 'Avec « Copier le résumé », vous pouvez le coller dans WhatsApp.'],
      nota: 'Il compte les commandes passées sur la page, pas celles par téléphone ou en boutique.',
      frases: ['statistiques', 'combien j ai vendu', 'combien de visites', 'parfum le plus vendu', 'le plus commande', 'combien de gens visitent la page', 'ventes du mois', 'combien de commandes j ai eu', 'gains', 'combien j ai gagne'],
    },
    respaldo: {
      titulo: 'Garder une copie de tout',
      pasos: ['Touchez « Réglages » et descendez jusqu’à « Sauvegarde ».', 'Touchez « Télécharger une sauvegarde ». Un fichier avec vos coordonnées, le menu et les commandes est téléchargé.', 'Gardez-le, ou envoyez-le-vous par e-mail. Une fois par semaine suffit.'],
      nota: 'Ce fichier contient les noms et téléphones de vos clients : ne le partagez pas.',
      frases: ['faire une sauvegarde', 'copie de securite', 'telecharger les donnees', 'garder une copie', 'ne pas perdre les donnees', 'tout telecharger', 'restaurer une copie'],
    },
    clave: {
      titulo: 'Changer le mot de passe',
      pasos: ['Touchez « Réglages ».', 'Dans « Modifier le mot de passe », saisissez le nouveau deux fois.', 'Touchez « Changer le mot de passe ».'],
      frases: ['changer mot de passe', 'nouveau mot de passe', 'on a vu mon mot de passe', 'securite du compte', 'un employe qui connaissait le mot de passe est parti'],
    },
    entrar: {
      titulo: 'Se connecter au panneau',
      pasos: ['Allez à l’adresse de votre page et ajoutez /admin à la fin. Vous pouvez aussi toucher « Accès propriétaire », tout en bas de votre page.', 'Saisissez votre e-mail et votre mot de passe.', 'Touchez « Se connecter ».'],
      nota: 'Si vous avez oublié le mot de passe, écrivez à la personne qui a créé votre page : elle vous aidera à en mettre un nouveau.',
      frases: ['comment entrer dans le panneau', 'se connecter', 'j ai oublie mon mot de passe', 'je ne peux pas entrer', 'entrer depuis un autre telephone', 'entrer depuis l ordinateur'],
    },
    'volver-atras': {
      titulo: 'Annuler un changement',
      pasos: ['Si vous avez changé un parfum, une taille ou un dessert : touchez « Modifier » à cet endroit et descendez jusqu’à « Versions précédentes ».', 'Si vous avez changé des coordonnées, des textes ou des couleurs : « Mon commerce », et descendez jusqu’à « Versions précédentes ».', 'Cherchez comment c’était avant et touchez « Utiliser cette version ».'],
      frases: ['annuler un changement', 'revenir en arriere', 'je me suis trompe', 'comme avant', 'version precedente', 'j ai tout casse', 'change quelque chose par erreur', 'recuperer le prix precedent'],
    },
    compartir: {
      titulo: 'Voir et partager votre page',
      pasos: ['Touchez « Voir ma page », en haut à droite.', 'Copiez l’adresse affichée en haut du navigateur.', 'Collez-la sur votre Instagram, votre statut WhatsApp ou votre fiche Google.'],
      frases: ['voir ma page', 'a quoi ressemble ma page', 'partager le lien', 'quelle est l adresse de ma page', 'mettre le lien sur instagram', 'envoyer la page aux clients', 'comment les clients la voient'],
    },
    lectura: {
      titulo: 'Agrandir le texte de votre page : le bouton « Aa »',
      pasos: ['Il est en haut à droite de votre page, et chaque client l’utilise s’il veut.', '« Texte plus grand » agrandit les textes. « Plus de contraste » les fait ressortir et retire la photo de fond.', 'Chacun le change seulement sur son téléphone ou son ordinateur : les autres voient toujours la page telle que vous l’avez faite.'],
      frases: ['c est quoi le bouton aa', 'texte plus grand', 'agrandir les lettres', 'texte trop petit', 'on lit mal', 'les clients n arrivent pas a lire', 'plus de contraste', 'accessibilite'],
    },
    cobrar: {
      titulo: 'Encaisser par carte, virement ou Mercado Pago',
      pasos: ['La page n’encaisse pas : elle prend seulement la commande.', 'Convenez du paiement avec le client par WhatsApp ou à la remise.', 'Si vous acceptez les virements, vous pouvez l’indiquer dans « Mon commerce », dans « Textes de ma page » ou « Questions fréquentes ».'],
      frases: ['encaisser avec mercado pago', 'payer par carte', 'virement bancaire', 'comment on me paie', 'paiement en ligne', 'especes', 'moyens de paiement', 'faire une facture'],
    },
    envio: {
      titulo: 'Coût et zone de livraison',
      pasos: ['La page ne calcule pas la livraison : le total ne comprend que les glaces.', 'Indiquez le coût au client par WhatsApp quand vous confirmez la commande.', 'Vous pouvez aussi l’écrire dans « Mon commerce », dans « Questions fréquentes » : par exemple, jusqu’où vous allez et combien ça coûte.'],
      frases: ['faire payer la livraison', 'cout de livraison', 'zone de livraison', 'combien coute la livraison', 'jusqu ou nous livrons', 'prix de la livraison', 'livreur'],
    },
    problema: {
      titulo: 'Quelque chose ne marche pas',
      pasos: ['Vérifiez votre connexion : essayez d’ouvrir une autre page.', 'Fermez la page et rouvrez-la.', 'Si c’est toujours pareil, faites une capture d’écran et envoyez-la à la personne qui a créé votre page, en expliquant ce que vous faisiez.'],
      frases: ['ca ne marche pas', 'ne fonctionne pas', 'la page est cassee', 'il y a une erreur', 'ne charge pas', 'c est en panne', 'je ne peux pas enregistrer', 'c est bloque', 'j ai besoin d aide', 'support technique'],
    },
  },
} satisfies AyudaTraducida;
