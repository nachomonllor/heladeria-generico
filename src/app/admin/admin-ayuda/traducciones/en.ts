import { AyudaTraducida } from '../ayuda';
import { Lengua } from '../lengua';

const INGLES: Lengua = {
  vacias:
    'a an the i my me we our you your it its is are be am was do does did how what where when which who why can could would should want need like to of in on at for from with and or not no this that these those there here so if as by up please thanks hi hello some any all have has had get got ' +
    'will just too also them they their page web app site system today s t m ve re ll don dont im id',
  giros: [
    [/\b(ran out|run out|out of stock|no more|(none|nothing) left|sold out|(have|got) no|not any more|don t have( any)?|are out|we re out|there is no|there s no)\b/g, ' agotado '],
    [/\b(forgot|forget|don t remember|lost my|can t remember)\b/g, ' olvidada '],
    [/\b(best sell\w*|most (ordered|sold|popular)|sells? (the )?(most|best))\b/g, ' masvendida '],
    [/\b((does ?n t|not|is ?n t|won t|can t) (work|working|load|loading|open|opening|save))\b/g, ' nofunciona '],
    [/\b(go back|undo|as it was|like before)\b/g, ' deshacer '],
    [/\bsign(ing)? in\b|\blog(ging)? in\b/g, ' login '],
    [/\bhalf a kilo\b/g, ' size '],
  ],
  comidas:
    'ice cream creams flavor flavors flavour flavours taste tastes product products dessert desserts cake cakes bar bars cone cones sauce chocolate lemon strawberry vanilla dulce leche tramontana chip chips mint banana split pineapple passion fruit fruits ' +
    'mascarpone berries coconut pistachio almond almonds dark white peach orange grape cherry walnut raspberry tiramisu item items',
  iguales: {
    picture: 'photo', pictures: 'photo', image: 'photo', images: 'photo', pic: 'photo', pics: 'photo', foto: 'photo',
    cost: 'price', costs: 'price', prices: 'price', amount: 'price', much: 'price', pricing: 'price',
    remove: 'delete', erase: 'delete', removed: 'delete', deleted: 'delete', erased: 'delete',
    edit: 'change', modify: 'change', update: 'change', changed: 'change', fix: 'correct', wrong: 'correct', typo: 'correct',
    create: 'add', new: 'add', upload: 'add',
    raise: 'increase', higher: 'increase',
    shipping: 'delivery', deliver: 'delivery', courier: 'delivery',
    cell: 'phone', cellphone: 'phone', mobile: 'phone', telephone: 'phone', number: 'phone',
    card: 'pay', payment: 'pay', payments: 'pay', charge: 'pay', cash: 'pay', paid: 'pay',
    hour: 'hours', schedule: 'hours', opening: 'hours', times: 'hours', time: 'hours', closed: 'hours', close: 'hours', holiday: 'hours',
    stats: 'statistics', sales: 'sell', sold: 'sell', selling: 'sell', visits: 'visitors', people: 'visitors',
    pass: 'password', passcode: 'password', copy: 'backup', url: 'link',
    tub: 'size', tubs: 'size', sizes: 'size', kilo: 'size', kilos: 'size', weight: 'size', weights: 'size', grams: 'size', quarter: 'size', half: 'size',
    color: 'colors', colour: 'colors', colours: 'colors', blue: 'colors', red: 'colors', black: 'colors', green: 'colors',
    letters: 'text', letter: 'text', font: 'text', texts: 'text', words: 'text', big: 'larger', bigger: 'larger', large: 'larger',
    broken: 'nofunciona', error: 'nofunciona', crash: 'nofunciona', crashed: 'nofunciona', down: 'nofunciona', mistake: 'deshacer', messed: 'deshacer',
    write: 'message', reply: 'message', answer: 'message', contact: 'message', talk: 'message', canceled: 'cancel', cancelled: 'cancel', icon: 'favicon', languages: 'language',
  },
  terminaciones: /(ations|ation|ings|ing|ers|er|ed)$/,
  finales: /(es|s|e)$/,
  comunes: 'change edit put show shop store customer customers client old correct',
};

export default {
  lengua: INGLES,
  temas: {
    'ver-pedidos': {
      titulo: 'See your orders',
      pasos: ['Tap “Orders” in the menu at the top.', 'Orders are listed one below the other. Each one shows what was ordered, the total, whether it’s pickup or delivery, and the phone number.', 'With the buttons at the top (Pending, In preparation, Ready…) you see only the orders with that status.'],
      nota: 'The order is saved here even if the customer never sends the WhatsApp message.',
      frases: ['where do i see the orders', 'what did they order', 'how do i know if an order came in', 'list of new orders', 'todays orders', 'i did not get the whatsapp of the order', 'customer address', 'an order arrived'],
    },
    'estado-pedido': {
      titulo: 'Mark an order as ready or delivered',
      pasos: ['Tap “Orders”.', 'Find the order and tap the list that says “Pending”.', 'Choose “In preparation”, “Ready”, “Delivered” or “Cancelled”. It saves by itself.'],
      frases: ['change order status', 'mark as delivered', 'mark it is ready', 'i already delivered the order', 'cancel an order', 'the customer cancelled', 'order pending to ready'],
    },
    'contestar-cliente': {
      titulo: 'Write to the customer who placed an order',
      pasos: ['Tap “Orders”.', 'On the order, tap the green “WhatsApp” button. The chat with that customer opens.'],
      frases: ['reply to the customer', 'talk to the customer', 'send a message to the customer', 'answer an order', 'confirm the order to the customer', 'contact a client'],
    },
    'borrar-pedido': {
      titulo: 'Delete an order, or recover a deleted one',
      pasos: ['Tap “Orders”.', 'On the order, tap “Delete”. It goes to the trash, it isn’t lost.', 'To recover it, tap “Trash” at the top (swipe the buttons with your finger) and then “Restore”.'],
      frases: ['delete an order', 'remove a test order', 'i deleted an order by accident', 'recover an order', 'an order disappeared', 'clear old orders'],
    },
    agotado: {
      titulo: 'Say a flavor is sold out or running low',
      pasos: ['Tap “Flavors”.', 'Find the flavor and tap “Sold out”. It can’t be ordered from that moment on.', 'If it’s running low, tap the biggest size it’s enough for: “Up to ½ kg”, for example. It can’t be chosen for bigger tubs.', 'When you have it again, tap “In stock”.'],
      nota: 'The page doesn’t subtract what you sell over the counter: you’re the one who tells it, with one tap.',
      frases: ['i ran out of chocolate', 'no more lemon', 'sold out', 'out of stock', 'running low on a flavor', 'not enough for a kilo', 'only half a tub left', 'stop people from ordering it', 'available again', 'back in stock', 'how much is left of each flavor', 'low stock'],
    },
    agregar: {
      titulo: 'Add a new flavor or a dessert',
      pasos: ['For a flavor, tap “Flavors” and then “+ Add flavor”. For a dessert or a cake, “Other products”.', 'Enter the name. In “Category”, say where it goes: Creams, Chocolates, Fruit sorbets.', 'If it’s a dessert, enter the price too. Flavors don’t have one: the price belongs to the size.', 'If you have a photo, tap “Choose photo”.', 'Tap “Save”.'],
      frases: ['add a flavor', 'new flavor', 'start selling something', 'add a product', 'add a dessert', 'create a flavor', 'add a cake', 'make a special offer', 'add a promotion', 'a flavor is missing'],
    },
    foto: {
      titulo: 'Add or change the photo of an ice cream',
      pasos: ['Tap “Flavors”, “Sizes” or “Other products”.', 'Find it and tap “Add photo” (for flavors, “More options” first). If it already has one, the button says “Change photo”.', 'Choose the photo from your phone. It saves by itself and shows on your page.'],
      nota: 'Photos look best in daylight, with the ice cream up close.',
      frases: ['upload a photo', 'change the photo of a flavor', 'add an image', 'load photos', 'take the photo off', 'the photo came out wrong', 'picture of the tub'],
    },
    borrar: {
      titulo: 'Delete a flavor, or recover a deleted one',
      pasos: ['Tap “Flavors”. For a size or a dessert, its own section.', 'Find it, tap “More options” and then “Delete”. It goes to the trash, it isn’t lost.', 'To recover it, tap “Trash” at the top and then “Restore”.'],
      nota: 'If it only ran out for today, “Sold out” is better. If you’ve stopped making it for now, “Hide”.',
      frases: ['delete a flavor', 'remove a product', 'take a flavor off the list', 'i deleted something by accident', 'recover a deleted flavor', 'trash', 'a flavor disappeared', 'hide a flavor', 'we stopped making it', 'forever'],
    },
    editar: {
      titulo: 'Correct the name or description of a flavor',
      pasos: ['Tap “Flavors”. For a dessert, “Other products”.', 'Find it, tap “More options” and then “Edit”.', 'Correct the name, the description or the category.', 'Tap “Save”.'],
      frases: ['change the name of a flavor', 'change the ingredients', 'add an ingredient', 'correct the description', 'it is misspelled', 'edit a flavor', 'change the category'],
    },
    orden: {
      titulo: 'Choose what is shown first',
      pasos: ['Tap “Flavors”, “Sizes” or “Other products”.', 'Use the ▲ and ▼ arrows to move each one up or down the list.', 'For sizes and other products, “Feature” shows it on your home page. Up to six fit.'],
      frases: ['change the order of the list', 'sort the flavors', 'put it first', 'feature a dessert', 'show it on the home page', 'move up', 'featured', 'arrange the list'],
    },
    precio: {
      titulo: 'Change a price',
      pasos: ['For the quarter, half or full kilo, tap “Sizes”. For a dessert, “Other products”.', 'Find it and tap “Edit”.', 'Enter the new price, numbers only: 16000.', 'Tap “Save”. The change is already on your page.'],
      nota: 'The price belongs to the size, not the flavor: change it once and it applies to all.',
      frases: ['change a price', 'raise the prices', 'increase the price of the kilo', 'update prices', 'lower the price', 'how much it costs', 'where do i set the price', 'the price is wrong', 'new price'],
    },
    tamanos: {
      titulo: 'Change the sizes and how many flavors fit',
      pasos: ['Tap “Sizes”.', 'Tap “Edit” on the one you want to change, or “+ Add size” for a new one.', 'Enter the weight in grams (half a kilo is 500) and how many flavors fit.', 'Tap “Save”. It applies to every flavor.'],
      frases: ['add a size', 'sell three quarters', 'how many flavors fit', 'number of flavors per tub', 'change the weight', 'maximum flavors', 'add a two kilo tub', 'allow more flavors', 'new size', 'weights i sell'],
    },
    horarios: {
      titulo: 'Change the opening hours',
      pasos: ['Tap “My business” and scroll down to “Opening hours”.', 'Correct the days and times. With “+ Add opening hours” you add another row.', 'Tap “Save changes”.'],
      nota: 'The hours are informative: the page still takes orders when you’re closed.',
      frases: ['change opening hours', 'what time i open', 'closed on mondays', 'closed for a holiday', 'i am on vacation', 'days we open', 'we close earlier'],
    },
    whatsapp: {
      titulo: 'Change the WhatsApp that receives the orders',
      pasos: ['Tap “My business”.', 'In “WhatsApp that receives the orders” enter the number with no spaces: 54 9, area code and number. For example: 5491122334455.', 'Tap “Save changes”.', 'Place a test order to check that it arrives.'],
      frases: ['change whatsapp', 'i have another whatsapp', 'i changed my phone number', 'orders go to the old phone', 'new number', 'orders arrive at another phone'],
    },
    datos: {
      titulo: 'Change the name, address or social media',
      pasos: ['Tap “My business”.', 'In “Details and contact” correct the name, address, town, Instagram or Facebook.', 'Tap “Save changes”.'],
      frases: ['change the address', 'we moved', 'add instagram', 'add facebook', 'change the name of the shop', 'the map is wrong', 'google maps', 'social media', 'where we are located'],
    },
    portada: {
      titulo: 'Change the main photo on the home page',
      pasos: ['Tap “My business” and scroll down to “Main photo”.', 'Tap “Add photo” or “Change photo” and choose one.', 'Tap “Save changes”.'],
      frases: ['main photo', 'photo of the shop', 'cover photo', 'big photo on the home page', 'photo of the shop front', 'home page photo'],
    },
    logo: {
      titulo: 'Add your logo and the tab icon',
      pasos: ['Tap “My business” and scroll down to “Logo”.', 'Tap “Upload an image” and choose your logo.', 'Further down, in “Tab icon”, you can choose another little picture for the browser.', 'Tap “Save changes”.'],
      frases: ['change logo', 'put my logo', 'favicon', 'tab icon', 'browser icon', 'my brand'],
    },
    textos: {
      titulo: 'Change the texts on your page',
      pasos: ['Tap “My business” and scroll down to “Texts on my page”.', 'Write the main phrase, the introduction or any text you want to change.', 'Tap “Save changes”.'],
      nota: 'If you leave a text empty, the suggested one in gray is used.',
      frases: ['change the texts', 'change the main phrase', 'slogan', 'introduction of the business', 'page title', 'write who we are', 'welcome text', 'frequently asked questions'],
    },
    'mostrar-precios': {
      titulo: 'Show or hide all prices',
      pasos: ['Tap “My business” and scroll down to “Prices”.', 'Turn “Show prices on my page” on or off. You also choose the currency there.', 'Tap “Save changes”.'],
      frases: ['hide the prices', 'do not show prices', 'hide all prices', 'change the currency', 'prices in dollars'],
    },
    idioma: {
      titulo: 'Change the language of your page',
      pasos: ['Tap “Language”.', 'Tap the one you want. It changes instantly, in your panel and on the page your customers see.', 'Below you’ll see what stayed as you wrote it, in case you want to change it.'],
      frases: ['change the language', 'put the page in spanish', 'english', 'french', 'portuguese', 'translate the page', 'foreign customers', 'tourists'],
    },
    colores: {
      titulo: 'Change the colors or the background',
      pasos: ['Tap “Appearance”.', 'Choose a background color, or an image. The button color is further down.', 'See how it looks in the preview.', 'Tap “Save appearance”.'],
      frases: ['change color', 'background color', 'change the background', 'background image', 'button color', 'make the page black', 'i do not like the colors', 'change the design'],
    },
    resumen: {
      titulo: 'See how much you sell and who visits',
      pasos: ['Tap “Summary”.', 'At the top choose 7, 15 or 30 days.', 'You see the visits, the orders and what’s ordered most.', 'With “Copy summary” you can paste it into WhatsApp.'],
      nota: 'It counts orders placed on the page, not those made by phone or at the shop.',
      frases: ['statistics', 'how much did i sell', 'how many visits do i have', 'most ordered flavor', 'best selling', 'how many people visit the page', 'sales this month', 'how many orders did i have', 'earnings', 'how much money did i make'],
    },
    respaldo: {
      titulo: 'Keep a copy of everything',
      pasos: ['Tap “Settings” and scroll down to “Backup”.', 'Tap “Download a backup”. A file with your details, menu and orders is downloaded.', 'Keep it, or email it to yourself. Once a week is fine.'],
      nota: 'That file has your customers’ names and phone numbers: don’t share it.',
      frases: ['make a backup', 'security copy', 'download the data', 'save a copy', 'do not lose the data', 'download everything', 'restore a copy'],
    },
    clave: {
      titulo: 'Change your password',
      pasos: ['Tap “Settings”.', 'In “Change your password” type the new one twice.', 'Tap “Change password”.'],
      frases: ['change password', 'new password', 'someone saw my password', 'account security', 'an employee who knew the password left'],
    },
    entrar: {
      titulo: 'Sign in to the panel',
      pasos: ['Go to your page’s address and add /admin at the end. You can also tap “Owner sign-in”, at the very bottom of your page.', 'Enter your email and password.', 'Tap “Sign in”.'],
      nota: 'If you forgot your password, write to whoever built your page: they’ll help you set a new one.',
      frases: ['how do i sign in', 'log in', 'i forgot my password', 'i cannot get in', 'enter from another phone', 'enter from the computer', 'enter the panel'],
    },
    'volver-atras': {
      titulo: 'Undo a change',
      pasos: ['If you changed a flavor, a size or a dessert: tap “Edit” there and scroll down to “Previous versions”.', 'If you changed details, texts or colors: “My business”, and scroll down to “Previous versions”.', 'Find how it was before and tap “Use this version”.'],
      frases: ['undo a change', 'go back', 'i made a mistake', 'as it was before', 'previous version', 'i messed something up', 'changed something by accident', 'recover the previous price'],
    },
    compartir: {
      titulo: 'View and share your page',
      pasos: ['Tap “View my page”, at the top right.', 'Copy the address shown at the top of the browser.', 'Paste it on your Instagram, your WhatsApp status or your Google listing.'],
      frases: ['view my page', 'how does my page look', 'share the link', 'what is the address of my page', 'put the link on instagram', 'send the page to customers', 'how customers see it'],
    },
    lectura: {
      titulo: 'Make the text on your page larger: the “Aa” button',
      pasos: ['It’s at the top right of your page, and each customer uses it if they want.', '“Larger text” makes the text bigger. “More contrast” makes it stand out more and removes the background photo.', 'Each person changes it only on their own phone or computer: everyone else still sees the page as you set it up.'],
      frases: ['what is the aa button', 'larger text', 'make the letters bigger', 'text too small', 'hard to read', 'customers cannot read it', 'more contrast', 'accessibility'],
    },
    cobrar: {
      titulo: 'Take card, transfer or Mercado Pago payments',
      pasos: ['The page doesn’t take payments: it only takes the order.', 'Arrange payment with the customer on WhatsApp or on delivery.', 'If you accept transfers, you can say so in “My business”, in “Texts on my page” or in “Frequently asked questions”.'],
      frases: ['charge with mercado pago', 'pay by card', 'bank transfer', 'how do they pay me', 'online payment', 'cash', 'payment methods', 'make an invoice'],
    },
    envio: {
      titulo: 'Delivery cost and area',
      pasos: ['The page doesn’t calculate delivery: the total is only for the ice cream.', 'Tell the customer the cost on WhatsApp when you confirm the order.', 'You can also write it in “My business”, in “Frequently asked questions”: for example, how far you go and how much it costs.'],
      frases: ['charge for delivery', 'delivery cost', 'delivery area', 'how much is the delivery', 'how far we deliver', 'delivery price', 'courier'],
    },
    problema: {
      titulo: 'Something isn’t working',
      pasos: ['Check your internet: try opening another page.', 'Close the page and open it again.', 'If it’s still the same, take a screenshot and send it to whoever built your page, saying what you were doing.'],
      frases: ['it does not work', 'it is not working', 'the page is broken', 'it gives an error', 'it does not load', 'it is down', 'it will not let me save', 'it froze', 'i need help', 'technical support'],
    },
  },
} satisfies AyudaTraducida;
