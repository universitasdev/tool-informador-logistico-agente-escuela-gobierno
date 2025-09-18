const functions = require('@google-cloud/functions-framework');
const { Storage } = require('@google-cloud/storage');

// Inicializa el cliente de Cloud Storage.
const storage = new Storage();
const BUCKET_NAME = 'escuela-gobierno';

functions.http('getCourseMetadata', async (req, res) => {
  // Configura CORS para permitir llamadas desde la consola de Vertex AI
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'POST');
  res.set('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    // Maneja la solicitud pre-flight de CORS
    res.status(204).send('');
    return;
  }

  // El agente enviará los argumentos en una clave 'tool_params'
  const courseId = req.body.tool_params?.course_id;

  if (!courseId) {
    res.status(400).send({
      error: "El parámetro 'course_id' es requerido en el cuerpo de la petición bajo la clave 'tool_params'."
    });
    return;
  }

  // Construye la ruta al archivo metadata.json
  const filePath = `cursos_fuente/${courseId}/metadata.json`;

  try {
    const bucket = storage.bucket(BUCKET_NAME);
    const file = bucket.file(filePath);

    const [exists] = await file.exists();
    if (!exists) {
        res.status(404).send({ error: `No se encontró el archivo de metadatos para el curso: ${courseId}` });
        return;
    }

    const [content] = await file.download();
    const metadataJson = JSON.parse(content.toString());
    
    // El agente espera la respuesta dentro de una clave 'tool_result'
    res.status(200).send({ tool_result: metadataJson });

  } catch (e) {
    console.error(`Error procesando la solicitud para el curso ${courseId}:`, e);
    res.status(500).send({ error: `Ocurrió un error interno: ${e.message}` });
  }
});