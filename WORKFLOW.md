# Flujo de Trabajo y Despliegue (Workflow)

Este documento describe el flujo de trabajo establecido para el desarrollo y paso a producción de **NBA Stats App**, garantizando que el entorno público nunca se rompa por cambios experimentales.

## Estrategia de Ramas (Git Flow)

Para proteger el entorno de producción, trabajamos con un sistema de dos ramas principales:

1. **`main` (Producción):** 
   - Contiene el código estable y público. 
   - **NUNCA** se programa ni se hacen commits directamente en esta rama.
   - Vercel y Render están configurados para observar esta rama y desplegar automáticamente cualquier cambio que ingrese a ella.

2. **`dev` (Desarrollo):** 
   - Es nuestra rama de trabajo diario. 
   - Aquí se programan nuevas características, se arreglan bugs y se hacen pruebas.
   - Cuando se suben cambios a `dev`, Vercel genera automáticamente una **URL de Vista Previa (Preview URL)** secreta, permitiéndonos probar la web en un entorno idéntico a producción sin afectar a los usuarios reales.

## Ciclo de Vida de un Cambio

Cada vez que queremos agregar una nueva funcionalidad a la aplicación, seguimos estos pasos:

1. **Desarrollo:** La IA y el desarrollador trabajan en el código localmente estando en la rama `dev`.
2. **Commit y Push:** Se suben los cambios a GitHub (`git push origin dev`).
3. **Revisión en Preview (Vercel):** Se ingresa a la URL de vista previa generada por Vercel para probar la interfaz y asegurarse de que no haya errores.
4. **Paso a Producción (Merge):** Una vez que el código en `dev` ha sido probado y aprobado, se fusiona (merge) hacia la rama `main`.
5. **Despliegue Automático:** Al hacer el merge a `main`, Vercel y Render detectan la actualización y redespliegan la aplicación pública oficial.

## Consideraciones de Entorno

- **Backend (Render):** Actualmente Render despliega automáticamente lo que hay en `main`. Las pruebas del backend durante el desarrollo se hacen localmente (puerto 8000) o a través de despliegues controlados.
- **Variables de Entorno:** Las claves secretas y URLs base (como `NEXT_PUBLIC_API_URL` y `FRONTEND_URL`) están configuradas a nivel de servidor (en los dashboards de Vercel/Render) y **no** se suben al código fuente por motivos de seguridad.
