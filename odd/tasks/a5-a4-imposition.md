# A5 en A4: imposición, doble faz manual y armado

Feature: impresión doméstica de un libro A5 sobre hojas A4 a doble faz, con guía de impresión y armado.

## Specs

- S1: "Quiero que yo le pueda decir que el libro cada hoja del libro es A5, pero que voy a imprimir en hojas A4, en doble faz."
- S2: "necesito instrucciones claras y armado claro de como se imprimien esas hojas para que cuando las una, una arriba de la otra quede el cuaderno o libro armado, respetando el orden que le di de las hojas."
- S3: "y que me ayude a como colocar las hojas en la impresora, ya que voty a tener que imprimir oja por oja para hacer el doble faz"

## Tasks

- T1 · S1, S2 · inline · ya (sin repo git): Modelar armado de hojas (1 por hoja, cuadernillo, cortar y apilar) y el mapa hoja/cara/página.
- T2 · S1, S2 · inline · ya (sin repo git): Imponer el PDF a tamaño real con el orden correcto por hoja y cara.
- T3 · S1, S2 · inline · ya (sin repo git): Vista previa de hojas impuestas y guía de armado.
- T4 · S3 · inline · ya (sin repo git): Asistente de doble faz manual hoja por hoja con instrucciones para dar vuelta y cargar la hoja.
- T5 · S1, S2, S3 · inline · ya (sin repo git): Verificar orden de imposición, PDF, UI y ausencia de errores de JS.

## Log

- L1: "che esta app simple de JS y HTML arma un libro para imprimir, pero le falta tener en cuenta algunos detalles. en especial en como arma las paginas para que sean imprimibles.

Quiero que yo le pueda decir que el libro cada hoja del libro es A5, pero que voy a imprimir en hojas A4, en doble faz. pero necesito instrucciones claras y armado claro de como se imprimien esas hojas para que cuando las una, una arriba de la otra quede el cuaderno o libro armado, respetando el orden que le di de las hojas. y que me ayude a como colocar las hojas en la impresora, ya que voty a tener que imprimir oja por oja para hacer el doble faz"
- L2 (decisión): implementar dos armados explícitos, «Cuadernillo: doblar y abrochar» (anidado) y «Cortar y apilar» (dos mitades A5 por hoja A4, apiladas en orden), porque el pedido sirve a ambos modos de unir hojas. La impresión de 2 páginas por cara va a tamaño real (296×210 mm centrado en A4 apaisado de 297×210), sin sangrado ni marcas; el sangrado y las marcas siguen disponibles en 1 por hoja.
- L3 (evidencia): `node --test tests/imposition.test.mjs` → 10/10 tests pass (orden cuadernillo/stack/single, cada página una vez, límites de papel, espejo de Cara B, migración localStorage). Verificación headless Chrome/CDP: 48/48 checks (PDF A4 apaisado 297×210, MediaBox 841.89×595.276 pt, Count 8 para 16 páginas, mapa caras→PDF, botones del asistente imprimen una sola cara, fallback Carta/A4-en-A4, modo imprenta 296×210 sin escalado, sin errores JS). Verificador independiente `gentle-ai-verify`: S1, S2, S3 cumplen; sin bloqueadores. No hay repositorio git ni commits en el proyecto.
