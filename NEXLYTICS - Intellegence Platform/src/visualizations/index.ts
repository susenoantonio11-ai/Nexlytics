/**
 * Domain Visualizations - aggregator
 *
 * Three domains:
 * - Geospatial: 5 components (GeoMap, Choropleth, Heatmap, ClusterMap, RegionPerformance)
 * - NLP: 6 components (SentimentDashboard, WordCloud, TopicModel, Classification, ConfusionMatrix, AspectSentiment)
 * - Health: 6 components (PatientRisk, SurvivalCurve, FeatureImportance, Readmission, AnomalyMonitor, RiskStratification)
 *
 * All visualizations follow Nexlytics dark-neon enterprise theme and produce
 * SVG strings ready to embed in any HTML dashboard.
 */
export * as geospatial from "./geospatial";
export * as geospatial_research from "./geospatial_research";
export * as nlp from "./nlp";
export * as health from "./health";
export * as method_monitor from "./method_monitor";
export * as theme from "./_shared";
