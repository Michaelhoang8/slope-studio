// Reproduced from retained original NIST Misra1a.dat.
export const nist = {
  retrieved_at_utc: "2026-11-29T17:46:55.263517+00:00",
  source_url:
    "https://www.itl.nist.gov/div898/strd/nls/data/LINKS/DATA/Misra1a.dat",
  sha256: "9d3194d537d9a6bbf92eb819504070923a1885d0191f40b6b3aaeedd130b98e2",
  classification: "Observed NIST data, 1978 monomolecular adsorption study",
  rows: 14,
  columns: ["pressure", "volume"],
  model: "b1 * (1 - exp(-b2 * pressure))",
  certified: {
    b1: 238.94212918,
    b2: 0.00055015643181,
    residual_sum_squares: 0.12455138894,
  },
  parameter_transform: {
    x: "b1 / 100",
    y: "b2 * 10000",
  },
  loss: "sum of squared volume residuals / 10000",
  observations: [
    [77.6, 10.07],
    [114.9, 14.73],
    [141.1, 17.94],
    [190.8, 23.93],
    [239.9, 29.61],
    [289.0, 35.18],
    [332.8, 40.02],
    [378.4, 44.82],
    [434.8, 50.76],
    [477.3, 55.05],
    [536.8, 61.01],
    [593.1, 66.4],
    [689.1, 75.47],
    [760.0, 81.78],
  ],
};
export const nistPreset = {
  formula:
    "((10.07-100*x*(1-exp(-y*77.6/10000)))^2+(14.73-100*x*(1-exp(-y*114.9/10000)))^2+(17.94-100*x*(1-exp(-y*141.1/10000)))^2+(23.93-100*x*(1-exp(-y*190.8/10000)))^2+(29.61-100*x*(1-exp(-y*239.9/10000)))^2+(35.18-100*x*(1-exp(-y*289.0/10000)))^2+(40.02-100*x*(1-exp(-y*332.8/10000)))^2+(44.82-100*x*(1-exp(-y*378.4/10000)))^2+(50.76-100*x*(1-exp(-y*434.8/10000)))^2+(55.05-100*x*(1-exp(-y*477.3/10000)))^2+(61.01-100*x*(1-exp(-y*536.8/10000)))^2+(66.4-100*x*(1-exp(-y*593.1/10000)))^2+(75.47-100*x*(1-exp(-y*689.1/10000)))^2+(81.78-100*x*(1-exp(-y*760.0/10000)))^2)/10000",
  x: 2.5,
  y: 5,
  rate: 0.2,
  steps: 500,
  bounds: [1.7, 3.2, 3.8, 7.4],
};
