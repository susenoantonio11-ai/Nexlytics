/**
 * Forecaster (Rule-based MVP)
 * ============================
 * Simple time-series forecasting using:
 * - Moving average (default)
 * - Linear trend extrapolation
 *
 * For production, this is replaced by ARIMA/Prophet from Python backend.
 * Client-side version gives instant preview and works offline.
 *
 * Reference: Hyndman & Athanasopoulos (2018) - Forecasting Principles
 */
import type {
  Dataset,
  DataProfile,
  ForecastResult,
  ForecastPoint,
} from "../../types";

export class Forecaster {
  /**
   * Forecast future values of a numerical target column.
   *
   * @param dataset Time-ordered rows
   * @param targetColumn Column to forecast
   * @param dateColumn Optional datetime column for ordering
   * @param forecastPeriods Number of future periods to predict
   * @param method 'moving_average' or 'linear_trend'
   */
  forecast(
    dataset: Dataset,
    targetColumn: string,
    dateColumn: string | null,
    forecastPeriods: number = 30,
    method: "moving_average" | "linear_trend" = "linear_trend"
  ): ForecastResult {
    let rows = [...dataset.rows];

    // Sort by date if available
    if (dateColumn) {
      rows.sort((a, b) => {
        const da = new Date(String(a[dateColumn])).getTime();
        const db = new Date(String(b[dateColumn])).getTime();
        return da - db;
      });
    }

    const series = rows
      .map((r) => Number(r[targetColumn]))
      .filter((n) => !isNaN(n) && isFinite(n));

    if (series.length < 10) {
      return {
        method: `${method} (insufficient data)`,
        forecast: [],
        historicalLast: null,
        historicalMean: null,
        confidence: 0,
      };
    }

    const last = series[series.length - 1];
    const mean = series.reduce((s, v) => s + v, 0) / series.length;

    let forecast: ForecastPoint[];
    if (method === "moving_average") {
      forecast = this.movingAverageForecast(series, forecastPeriods);
    } else {
      forecast = this.linearTrendForecast(series, forecastPeriods);
    }

    // Compute RMSE on naive in-sample fit
    const rmse = this.computeNaiveRMSE(series);

    return {
      method,
      forecast,
      historicalLast: last,
      historicalMean: +mean.toFixed(4),
      rmse: +rmse.toFixed(4),
      confidence: 0.6, // rule-based MVP gets moderate confidence
    };
  }

  private movingAverageForecast(
    series: number[],
    periods: number,
    window: number = 7
  ): ForecastPoint[] {
    const w = Math.min(window, series.length);
    const recent = series.slice(-w);
    const avg = recent.reduce((s, v) => s + v, 0) / recent.length;
    return Array.from({ length: periods }, (_, i) => ({
      period: i + 1,
      value: +avg.toFixed(4),
    }));
  }

  private linearTrendForecast(series: number[], periods: number): ForecastPoint[] {
    const n = series.length;
    const xMean = (n - 1) / 2;
    const yMean = series.reduce((s, v) => s + v, 0) / n;

    let num = 0;
    let den = 0;
    for (let i = 0; i < n; i++) {
      num += (i - xMean) * (series[i] - yMean);
      den += (i - xMean) ** 2;
    }
    const slope = den === 0 ? 0 : num / den;
    const intercept = yMean - slope * xMean;

    return Array.from({ length: periods }, (_, i) => ({
      period: i + 1,
      value: +(intercept + slope * (n + i)).toFixed(4),
    }));
  }

  private computeNaiveRMSE(series: number[]): number {
    if (series.length < 2) return 0;
    let sumSq = 0;
    for (let i = 1; i < series.length; i++) {
      sumSq += (series[i] - series[i - 1]) ** 2;
    }
    return Math.sqrt(sumSq / (series.length - 1));
  }
}
