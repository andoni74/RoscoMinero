# Clasificación compartida con Supabase

El juego funciona como sitio estático en Vercel y usa Supabase para guardar una clasificación común. No hace falta instalar paquetes ni compilar el sitio.

## 1. Crear la base de datos

1. Crea un proyecto en [Supabase](https://supabase.com/dashboard). Guarda la contraseña de la base de datos en un lugar seguro.
2. En el proyecto, abre **SQL Editor** y crea una consulta nueva.
3. Copia y ejecuta el contenido de [`supabase/setup.sql`](supabase/setup.sql).
4. En **Project Settings → API** copia la **Project URL** y la clave pública **anon / publishable**. No uses `service_role` ni una clave secreta en el navegador.

La tabla permite leer la clasificación y añadir resultados. RLS y las restricciones SQL impiden modificar o borrar resultados desde el cliente y descartan valores fuera de rango. Si ya ejecutaste una versión anterior de este SQL, vuelve a ejecutarlo: elimina la regla que rechazaba los roscos terminados con algún fallo.

## 2. Conectar el juego

La URL y la clave pública ya están configuradas en [`js/supabase-config.js`](js/supabase-config.js), con los datos que proporcionaste. La URL se forma como `https://<project-ref>.supabase.co`; comprueba que coincide con **Project URL** en el panel de Supabase.

La clave pública se entrega al navegador y es visible para quien inspeccione la página. La seguridad depende de las políticas RLS; nunca pegues una clave `service_role` aquí.

Sin estos valores el juego sigue funcionando y guarda resultados localmente. Cuando conecta, envía resultados nuevos a Supabase y carga el top 10 compartido. Si la conexión falla, conserva el resultado local y muestra un aviso.

## 3. Publicar en Vercel

Sube el repositorio a GitHub y en Vercel importa ese repositorio. En la configuración del proyecto pon **Root Directory** en `web/el-rosco-minero-web`. Es un sitio estático: deja vacíos **Build Command** y **Output Directory** y despliega. Vercel servirá `index.html` junto con sus carpetas `assets`, `css` y `js`.

Después de configurar Supabase o cambiar la URL/clave, crea un nuevo despliegue. Prueba el sitio público en dos navegadores distintos: juega una partida en uno y comprueba que aparece en la clasificación del otro.

## Límites

La clasificación es pública y usa apodos, sin cuentas. El navegador envía el resultado, así que una persona técnica podría falsificar puntuaciones aunque las restricciones limiten los datos aceptados. Para una competición con resultados verificables habría que validar las respuestas en un servidor y añadir controles contra envíos automatizados.
