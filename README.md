# Q! Manager

## Instalación
1. Creá un proyecto en supabase.com. En **SQL Editor**, pegá y ejecutá `supabase.sql` (una sola vez).
2. En **Authentication**, desactivá el registro público (Allow new users to sign up) y creá tu usuario (Add user).
3. Asigná tu rol en SQL Editor:
   `insert into perfiles select id,'admin' from auth.users where email='TU_CORREO';`
   Para otras personas usá 'inventario', 'vendedor' o 'consulta'.
4. Editá `config.js` con la URL y la clave anon de tu proyecto.
5. En GitHub: New repository > Add file > Upload files > subí los 4 archivos (sueltos, sin carpeta) > Commit.
6. Settings > Pages > Deploy from a branch > `main` / `(root)` > Save.

El código en GitHub no contiene tus datos: quedan en Supabase. No subás respaldos ni claves secretas.

## Respaldos
Exportá las tablas desde Supabase (Table Editor > Export) cada semana y revisá qué respaldos incluye tu plan.
