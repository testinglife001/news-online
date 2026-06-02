const Redirect = require("../models/Redirect");

exports.list = async (req, res) => {
  try {
    const { page = 1, limit = 20, search } = req.query;
    const query = {};
    if (search) {
      query.$or = [
        { from: { $regex: search, $options: "i" } },
        { to: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [redirects, total] = await Promise.all([
      Redirect.find(query).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      Redirect.countDocuments(query),
    ]);
    res.json({
      success: true,
      data: redirects,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (error) {
    console.error("Redirect list error:", error);
    res.status(500).json({ success: false, message: "Failed to load redirects" });
  }
};

exports.get = async (req, res) => {
  try {
    const redirect = await Redirect.findById(req.params.id);
    if (!redirect) return res.status(404).json({ success: false, message: "Redirect not found" });
    res.json({ success: true, data: redirect });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to load redirect" });
  }
};

exports.create = async (req, res) => {
  try {
    const { from, to, statusCode, description } = req.body;
    if (!from || !to) return res.status(400).json({ success: false, message: "Both 'from' and 'to' paths are required" });
    const existing = await Redirect.findOne({ from });
    if (existing) return res.status(409).json({ success: false, message: "Redirect for this path already exists" });
    const redirect = await Redirect.create({
      from: from.startsWith("/") ? from : `/${from}`,
      to: to.startsWith("/") ? to : `/${to}`,
      statusCode: statusCode || 301,
      description: description || "",
    });
    res.status(201).json({ success: true, data: redirect });
  } catch (error) {
    console.error("Redirect create error:", error);
    res.status(500).json({ success: false, message: "Failed to create redirect" });
  }
};

exports.update = async (req, res) => {
  try {
    const { from, to, statusCode, description, isActive } = req.body;
    const update = {};
    if (from !== undefined) update.from = from.startsWith("/") ? from : `/${from}`;
    if (to !== undefined) update.to = to.startsWith("/") ? to : `/${to}`;
    if (statusCode !== undefined) update.statusCode = statusCode;
    if (description !== undefined) update.description = description;
    if (isActive !== undefined) update.isActive = isActive;
    const redirect = await Redirect.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!redirect) return res.status(404).json({ success: false, message: "Redirect not found" });
    res.json({ success: true, data: redirect });
  } catch (error) {
    console.error("Redirect update error:", error);
    res.status(500).json({ success: false, message: "Failed to update redirect" });
  }
};

exports.remove = async (req, res) => {
  try {
    const redirect = await Redirect.findByIdAndDelete(req.params.id);
    if (!redirect) return res.status(404).json({ success: false, message: "Redirect not found" });
    res.json({ success: true, message: "Redirect deleted" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to delete redirect" });
  }
};

exports.importCsv = async (req, res) => {
  try {
    const { rows } = req.body;
    if (!Array.isArray(rows) || rows.length === 0) {
      return res.status(400).json({ success: false, message: "CSV rows array is required" });
    }
    let created = 0;
    let skipped = 0;
    for (const row of rows) {
      const from = String(row.from || row[0] || "").trim();
      const to = String(row.to || row[1] || "").trim();
      if (!from || !to) continue;
      const exists = await Redirect.findOne({ from: from.startsWith("/") ? from : `/${from}` });
      if (exists) { skipped++; continue; }
      await Redirect.create({
        from: from.startsWith("/") ? from : `/${from}`,
        to: to.startsWith("/") ? to : `/${to}`,
        statusCode: parseInt(row.statusCode || row[2]) || 301,
        description: row.description || row[3] || "",
      });
      created++;
    }
    res.json({ success: true, created, skipped });
  } catch (error) {
    console.error("Redirect import error:", error);
    res.status(500).json({ success: false, message: "Failed to import redirects" });
  }
};

exports.exportCsv = async (req, res) => {
  try {
    const redirects = await Redirect.find({}).sort({ createdAt: -1 }).lean();
    const header = "from,to,statusCode,description";
    const rows = redirects.map((r) => `"${r.from}","${r.to}",${r.statusCode},"${(r.description || "").replace(/"/g, '""')}"`);
    const csv = [header, ...rows].join("\n");
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=redirects.csv");
    res.send(csv);
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to export redirects" });
  }
};
