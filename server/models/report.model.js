const mongoose = require("mongoose");
const { Content } = require("./content.model");

const ReportSchema = new mongoose.Schema(
  {
    report_type: { type: String, trim: true, index: true },
    research_methodology: { type: String, trim: true },
    data_sources: [{ type: String, trim: true }],
    report_period_start: { type: Date },
    report_period_end: { type: Date },
  },
  { _id: false }
);

ReportSchema.pre("validate", function setReportSchemaType(next) {
  this.schemaType = "Report";
  this.schema_type = "Report";
  next();
});

const Report = mongoose.models.Report || Content.discriminator("Report", ReportSchema);

module.exports = Report;
