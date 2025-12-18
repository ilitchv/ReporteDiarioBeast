const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bodyParser = require('body-parser');

// Configuración
const app = express();
const PORT = 5000;
const MONGO_URI = "mongodb+srv://BeastBetTwo:Amiguito2468@beastbet.lleyk.mongodb.net/beastbetdb?retryWrites=true&w=majority&appName=Beastbet";

// Middlewares
app.use(cors()); // Permite peticiones desde el navegador
app.use(bodyParser.json({ limit: '10mb' })); // Permite JSONs grandes

// Conexión a MongoDB
mongoose.connect(MONGO_URI)
  .then(() => console.log('✅ Conectado a MongoDB Atlas'))
  .catch(err => console.error('❌ Error conectando a MongoDB:', err));

// Definición del Esquema de Datos (Semana)
const WeekSchema = new mongoose.Schema({
  _id: String, // La clave será la fecha del lunes (YYYY-MM-DD)
  data: Object, // Todo el objeto dataStore de esa semana
  updatedAt: { type: Date, default: Date.now }
});

const WeekData = mongoose.model('WeekData', WeekSchema);

// Helpers
function getMondayStr(dateStr) {
  const d = new Date(dateStr + "T00:00:00"); // Force local YYYY-MM-DD parsing
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
  const monday = new Date(d.setDate(diff));
  
  const offset = monday.getTimezoneOffset();
  const dateLocal = new Date(monday.getTime() - (offset*60*1000));
  return dateLocal.toISOString().split('T')[0];
}

// Rutas API

// 1. Obtener rango de estadísticas
app.get('/api/stats/range', async (req, res) => {
  try {
    const { start, end } = req.query;
    if (!start || !end) {
      return res.status(400).json({ error: "Missing start or end date" });
    }

    // Calcular los lunes correspondientes al inicio y fin del rango
    // para traer todas las semanas que podrían contener datos.
    const startWeekId = getMondayStr(start);
    const endWeekId = getMondayStr(end);

    // Buscar semanas cuyo ID (Lunes) esté en el rango inclusivo de semanas
    const docs = await WeekData.find({
      _id: { $gte: startWeekId, $lte: endWeekId }
    });

    res.json({ success: true, data: docs });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

// 2. Obtener semana específica
app.get('/api/week/:id', async (req, res) => {
  try {
    const doc = await WeekData.findById(req.params.id);
    res.json(doc ? doc : { found: false });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

// 3. Guardar semana
app.post('/api/week/:id', async (req, res) => {
  try {
    const doc = await WeekData.findByIdAndUpdate(
      req.params.id, 
      { data: req.body, updatedAt: Date.now() }, 
      { upsert: true, new: true } // Crea si no existe, actualiza si existe
    );
    res.json({ success: true, doc });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`🚀 Servidor Beast corriendo en http://localhost:${PORT}`);
});