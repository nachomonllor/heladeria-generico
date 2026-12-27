# Heladería genérica

Página para heladerías en Angular + Supabase: el cliente arma su pote (tamaño y gustos), el pedido se guarda y después abre WhatsApp, y el dueño maneja todo desde su panel. Sale de la pizzería genérica.

- `/` → la heladería genérica (slug `heladeria`); su panel, en `/admin`.
- `/<slug>` → cualquier otra heladería cargada en la base; su panel, en `/<slug>/admin`.

## Cómo funcionan los gustos y los tamaños

- **Son independientes** y se eligen en cualquier orden. El precio lo tiene el tamaño, y los tamaños valen para todos los gustos.
- Cada tamaño tiene su peso en gramos y cuántos gustos entran.
- Cada gusto tiene `alcanza_gramos`: vacío = hay; `0` = se terminó; `500` = alcanza para potes de hasta medio kilo. El dueño lo cambia con un toque en `/admin/gustos`.
- La página no descuenta stock sola. Antes de guardar un pedido vuelve a mirar qué se terminó.
- **Balanzas (a futuro):** si algún día hay sensores debajo de los baldes, alcanza con que escriban en `alcanza_gramos`. La página ya sabe qué hacer con cualquier número.

Las reglas están en `src/app/nucleo/gustos.ts`, y la base, en `supabase/heladeria.sql` (ya aplicado).

## Idiomas

El dueño elige español, inglés, francés o portugués en `/admin/idioma` y cambia todo: panel, página, ayuda, manual y mensaje de WhatsApp. No hay traducción automática ni servicios de afuera: los textos están en `src/app/idiomas/en.ts`, `fr.ts` y `pt.ts`, y la ayuda en `src/app/admin/admin-ayuda/traducciones/`. La clave es el texto en español.

- En la base queda siempre lo que escribió el dueño. Los gustos y postres más comunes se traducen al mostrarlos; lo que no está en el diccionario se ve como lo escribió, y el panel se lo lista.
- Al sumar un texto en pantalla: en el HTML `{{ 'Hola' | tr }}`, en el código `tr('Hola')`, y la traducción en los tres archivos. Si falta alguna, falla `pruebas/18-idiomas.prueba.ts`.
- Una base nueva necesita la columna `negocios.idioma` (está al final de `supabase/heladeria.sql`).

## Correrlo

```
npm install
npm start          # http://localhost:4200
npx ng build
npm run e2e        # pruebas (Supabase simulado, no toca la base)
```

## Publicarlo en Firebase

```
firebase projects:create <id> --display-name "Heladeria Generico"
npx ng build
firebase deploy --only hosting --project <id>
```

### Publicación automática

Se trabaja en `dev`. Cada push a `main` compila y publica solo (`.github/workflows/publicar.yml`); si no compila, no se publica. Se ve en la pestaña Actions de GitHub. La llave de Firebase está en los secretos del repositorio, con el nombre `FIREBASE_SERVICE_ACCOUNT_TU_HELADERIA`; se crea una sola vez con `firebase init hosting:github`.

## Sumar una heladería

Cambiar los 4 datos de `supabase/nueva-heladeria.sql` y correrlo en el SQL Editor. **No hace falta rama, compilar ni deployar.** La página sale con el cartel de "página de muestra" y no se indexa en Google; al final del archivo está lo que hay que correr cuando el dueño acepta.

## Ayuda y manual

La Ayuda del panel (`/admin/ayuda`) y el manual (`public/manual.pdf`, y `manual-en`, `manual-fr`, `manual-pt`) salen del mismo archivo: `src/app/admin/admin-ayuda/temas.ts`. La Ayuda no usa inteligencia artificial ni servicios de afuera: busca el tema más parecido a la pregunta, tolerando errores de tipeo. Para enseñarle algo, sumar una frase o un tema ahí. Para rehacer el PDF después de un cambio:

```
npx ng build && npm run manual && npx ng build
```

## Dominio propio para un cliente

Poner su slug en `negocioPrincipal` (`src/environments/environment.ts`), compilar y deployar a otro proyecto de Firebase.

## A tener en cuenta

- **La base es la misma** que la de la plataforma multirrubro (proyecto Clinica2025, esquema `plataforma_negocios`). Lo que se separó es el código. La pizzería genérica también la usa.
- **El código ya no se comparte**: un arreglo hecho en la plataforma hay que repetirlo acá, y al revés.
- El plan gratis de Supabase se pausa tras una semana sin uso, y pausado la página no carga.
- El cartel de muestra solo existe en este sitio: las páginas con nombre de un negocio real hay que mandarlas con este dominio, no con el de la plataforma.
