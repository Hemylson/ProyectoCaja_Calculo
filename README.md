# Caja óptima

Calculadora web que usa derivadas para hallar la caja de base cuadrada que menos cuesta.
Proyecto de Cálculo Monovariable, por Emilson.

Es un sitio estático: no necesita servidor, instalación ni compilación.
Para probarlo en tu equipo, abre `index.html` en el navegador.

## Publicar en GitHub Pages

1. En GitHub crea un repositorio público, por ejemplo `caja-optima`.
2. Usa **Add file > Upload files** y arrastra el *contenido* de esta carpeta
   (`index.html` debe quedar en la raíz del repositorio). Haz **Commit changes**.
3. Ve a **Settings > Pages**.
4. En **Source** elige **Deploy from a branch**; rama `main`, carpeta `/ (root)`. Guarda.
5. En uno o dos minutos aparece el enlace: `https://TU-USUARIO.github.io/caja-optima/`.

Por consola:

    git init
    git add .
    git commit -m "Caja óptima"
    git branch -M main
    git remote add origin https://github.com/TU-USUARIO/caja-optima.git
    git push -u origin main

## Otros hostings

- **Netlify:** arrastra la carpeta a https://app.netlify.com/drop
- **Vercel:** importa el repositorio, sin comando de compilación.
- **Cualquier otro:** copia todos los archivos respetando las carpetas.

## Archivos

| Archivo | Qué hace |
|---|---|
| `index.html` | Estructura y textos |
| `css/styles.css` | Estilo oscuro y diseño para celular |
| `js/calc.js` | Área, costo, derivadas y bisección |
| `js/box.js` | Caja 3D que se pliega |
| `js/charts.js` | Gráficas del costo y la derivada |
| `js/app.js` | Conecta los datos con la pantalla y las animaciones (Anime.js) |
| `js/formato.js` | Formato de los números |
| `vendor/`, `fonts/` | Anime.js y la tipografía Archivo, con sus licencias |

## Cómo calcula

`V = x²h`, así que todo depende de `x`. El costo es `C(x) = a(kx² + 4V/x) + b(x + 2d)`,
con `k = 4` si la caja tiene solapas y `k = 2` si no. El programa busca con bisección
dónde `C′(x)` pasa de negativa a positiva y redondea al milímetro.

Con los datos del informe debe dar: base 23.6 cm, altura 48.5 cm y 4 684 COP.
