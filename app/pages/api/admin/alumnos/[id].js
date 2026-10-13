const { pool } = require('../../../../lib/db');
const { estaAutenticado } = require('../../../../lib/auth');

export default async function handler(req, res) {
  if (!estaAutenticado(req)) {
    return res.status(401).json({ error: 'No autorizado' });
  }

  const { id } = req.query;

  if (req.method === 'PUT') {
    const { rows: existe } = await pool.query('SELECT id FROM alumnos WHERE id = $1', [id]);
    if (!existe[0]) {
      return res.status(404).json({ error: 'Alumno no encontrado' });
    }
    const { nombre, email, telefono, preparatoria_procedencia } = req.body;
    if (!nombre || !nombre.trim()) {
      return res.status(400).json({ error: 'El nombre es obligatorio' });
    }
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ error: 'Correo inválido' });
    }
    try {
      await pool.query(
        'UPDATE alumnos SET nombre = $1, email = $2, telefono = $3, preparatoria_procedencia = $4 WHERE id = $5',
        [nombre.trim(), email.trim().toLowerCase(), telefono || null, preparatoria_procedencia || null, id]
      );
      return res.status(200).json({ ok: true });
    } catch (e) {
      if (e.code === '23505') {
        return res.status(409).json({ error: 'Ya existe otra cuenta con ese correo' });
      }
      return res.status(500).json({ error: 'Error al guardar. Intenta de nuevo.' });
    }
  }

  if (req.method === 'DELETE') {
    const { rows: existe } = await pool.query('SELECT id FROM alumnos WHERE id = $1', [id]);
    if (!existe[0]) {
      return res.status(404).json({ error: 'Alumno no encontrado' });
    }
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Siempre se borra primero el historial de examenes (examen_reactivos
      // depende de examenes por llave foránea).
      const { rows: examenesDelAlumno } = await client.query('SELECT id FROM examenes WHERE alumno_id = $1', [id]);
      const idsExamenes = examenesDelAlumno.map((e) => e.id);
      if (idsExamenes.length > 0) {
        await client.query('DELETE FROM examen_reactivos WHERE examen_id = ANY($1)', [idsExamenes]);
        await client.query('DELETE FROM examenes WHERE id = ANY($1)', [idsExamenes]);
      }

      // ?soloHistorial=1 : deja la cuenta del alumno intacta, pero deja todo
      // en cero para empezar de nuevo — no solo el examen: también borra sus
      // intentos del módulo de Lectura de velocidad y limpia la Ficha de
      // Registro (puntajes, palabras/tiempo de lectura, etc.), ya que esos
      // datos habían quedado precargados con el intento anterior.
      if (req.query.soloHistorial) {
        await client.query('DELETE FROM lecturas_velocidad_intentos WHERE alumno_id = $1', [id]);
        await client.query('DELETE FROM vocacional_respuestas WHERE alumno_id = $1', [id]);
        await client.query('DELETE FROM tmms_respuestas WHERE alumno_id = $1', [id]);
        await client.query('UPDATE alumnos SET ficha_registro = NULL WHERE id = $1', [id]);
        await client.query('COMMIT');
        return res.status(200).json({ ok: true, soloHistorial: true });
      }

      // Sin ese parámetro: borra la cuenta completa del alumno.
      await client.query('DELETE FROM lecturas_velocidad_intentos WHERE alumno_id = $1', [id]);
      await client.query('DELETE FROM password_resets WHERE alumno_id = $1', [id]);
      // vocacional_respuestas NO tiene ON DELETE CASCADE (a diferencia de
      // tmms_respuestas y hamilton_evaluaciones, que si la tienen) -- hay
      // que borrarla explicitamente o el DELETE de abajo falla por la
      // llave foranea si el alumno ya presento el test vocacional.
      await client.query('DELETE FROM vocacional_respuestas WHERE alumno_id = $1', [id]);
      await client.query('DELETE FROM alumnos WHERE id = $1', [id]);
      await client.query('COMMIT');
      return res.status(200).json({ ok: true, soloHistorial: false });
    } catch (e) {
      await client.query('ROLLBACK');
      return res.status(500).json({ error: e.message });
    } finally {
      client.release();
    }
  }

  const { rows: alumnoRows } = await pool.query('SELECT id, nombre, email, telefono, preparatoria_procedencia, creado_en, ficha_registro FROM alumnos WHERE id = $1', [id]);
  const alumno = alumnoRows[0];
  if (!alumno) {
    return res.status(404).json({ error: 'Alumno no encontrado' });
  }

  const { rows: examenes } = await pool.query(
    `SELECT e.id, e.iniciado_en, e.finalizado_en, e.salidas_pantalla,
            count(er.id) AS total,
            count(er.id) FILTER (WHERE o.es_correcta) AS correctas
     FROM examenes e
     JOIN examen_reactivos er ON er.examen_id = e.id
     LEFT JOIN opciones o ON o.id = er.opcion_respondida_id
     WHERE e.alumno_id = $1 AND e.estado = 'finalizado'
     GROUP BY e.id
     ORDER BY e.finalizado_en DESC`,
    [id]
  );

  const { rows: filasMateria } = await pool.query(
    `SELECT e.id AS examen_id, c.nombre AS categoria, padre.nombre AS categoria_padre,
            count(er.id) AS total,
            count(er.id) FILTER (WHERE o.es_correcta) AS correctas,
            count(er.id) FILTER (WHERE er.opcion_respondida_id IS NOT NULL AND NOT o.es_correcta) AS incorrectas,
            count(er.id) FILTER (WHERE er.opcion_respondida_id IS NULL) AS sin_contestar
     FROM examenes e
     JOIN examen_reactivos er ON er.examen_id = e.id
     JOIN reactivos r ON r.id = er.reactivo_id
     JOIN categorias c ON c.id = r.categoria_id
     LEFT JOIN categorias padre ON padre.id = c.categoria_padre_id
     LEFT JOIN opciones o ON o.id = er.opcion_respondida_id
     WHERE e.alumno_id = $1 AND e.estado = 'finalizado'
     GROUP BY e.id, c.nombre, padre.nombre
     ORDER BY e.id, MIN(er.orden)`,
    [id]
  );

  const categoriasPorExamen = {};
  for (const f of filasMateria) {
    if (!categoriasPorExamen[f.examen_id]) categoriasPorExamen[f.examen_id] = [];
    categoriasPorExamen[f.examen_id].push({
      categoria: f.categoria_padre ? `${f.categoria_padre} › ${f.categoria}` : f.categoria,
      total: parseInt(f.total, 10),
      correctas: parseInt(f.correctas, 10),
      incorrectas: parseInt(f.incorrectas, 10),
      sinContestar: parseInt(f.sin_contestar, 10),
      porcentaje: Math.round((parseInt(f.correctas, 10) / parseInt(f.total, 10)) * 100),
    });
  }

  const historial = examenes.map((e) => ({
    examenId: e.id,
    iniciadoEn: e.iniciado_en,
    finalizadoEn: e.finalizado_en,
    salidasPantalla: e.salidas_pantalla || 0,
    total: parseInt(e.total, 10),
    correctas: parseInt(e.correctas, 10),
    porcentaje: Math.round((parseInt(e.correctas, 10) / parseInt(e.total, 10)) * 100),
    porCategoria: categoriasPorExamen[e.id] || [],
  }));

  // Resultado más reciente del módulo de Lectura (si ya lo presentó), para
  // que la Ficha de Registro pueda mostrarlo sin captura manual.
  const { rows: lecturaRows } = await pool.query(
    `SELECT i.id, i.estado, i.tiempo_segundos, l.titulo, l.total_palabras,
            count(r.id) FILTER (WHERE r.opcion_id IS NOT NULL) AS respondidas,
            count(r.id) FILTER (WHERE o.es_correcta) AS correctas,
            count(pr.id) AS total_preguntas
     FROM lecturas_velocidad_intentos i
     JOIN lecturas_velocidad l ON l.id = i.lectura_velocidad_id
     LEFT JOIN lecturas_velocidad_preguntas pr ON pr.lectura_velocidad_id = l.id
     LEFT JOIN lecturas_velocidad_respuestas r ON r.intento_id = i.id AND r.pregunta_id = pr.id
     LEFT JOIN lecturas_velocidad_opciones o ON o.id = r.opcion_id
     WHERE i.alumno_id = $1
     GROUP BY i.id, l.titulo, l.total_palabras
     ORDER BY i.id DESC LIMIT 1`,
    [id]
  );
  const lv = lecturaRows[0];
  const lectura = lv
    ? {
        titulo: lv.titulo,
        estado: lv.estado,
        totalPalabras: lv.total_palabras,
        tiempoSegundos: lv.tiempo_segundos,
        ppm: lv.tiempo_segundos > 0 ? Math.round((lv.total_palabras / lv.tiempo_segundos) * 60) : null,
        aciertos: parseInt(lv.correctas, 10) || 0,
        totalPreguntas: parseInt(lv.total_preguntas, 10) || 0,
      }
    : null;

  // Resultado vocacional (si ya lo presento): solo lectura para el personal.
  const { rows: vocRows } = await pool.query(
    `SELECT puntaje_area_i, puntaje_area_ii, puntaje_area_iii, puntaje_area_iv, puntaje_area_v, creado_en
     FROM vocacional_respuestas WHERE alumno_id = $1`,
    [id]
  );
  const v = vocRows[0];
  const vocacional = v
    ? {
        puntajes: { I: v.puntaje_area_i, II: v.puntaje_area_ii, III: v.puntaje_area_iii, IV: v.puntaje_area_iv, V: v.puntaje_area_v },
        fecha: v.creado_en,
      }
    : null;

  return res.status(200).json({ alumno, historial, lectura, vocacional });
}
