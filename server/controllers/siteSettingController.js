const SiteSetting = require("../models/SiteSetting");

exports.get = async (req, res) => {
  try {
    let settings = await SiteSetting.findOne();
    if (!settings) {
      settings = await SiteSetting.create({});
    }
    res.json({ success: true, data: settings });
  } catch (error) {
    console.error("Settings get error:", error);
    res.status(500).json({ success: false, message: "Failed to load settings" });
  }
};

exports.update = async (req, res) => {
  try {
    let settings = await SiteSetting.findOne();
    if (!settings) {
      settings = await SiteSetting.create(req.body);
    } else {
      Object.assign(settings, req.body);
      await settings.save();
    }
    res.json({ success: true, data: settings });
  } catch (error) {
    console.error("Settings update error:", error);
    res.status(500).json({ success: false, message: "Failed to update settings" });
  }
};
