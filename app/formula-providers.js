// External calculators are handoffs, never aliases for a local formula.
export const providers={
 'Barrett Universal II':{url:'https://calc.apacrs.org/barrett_universal2105/',note:'External calculator. Optional Edge/Chrome extension fills one scenario for your review in Lens planning. You click Calculate on the official site; results are not imported.'},
 'Kane':{url:'https://www.iolformula.com/',note:'External calculator. Confirm its required biometry, sex and exact lens constant on the provider site.'},
 'EVO 2.0':{url:'https://www.evoiolcalculator.com/',note:'External calculator. Select the appropriate lens model and optical SRK/T A-constant per the provider instructions.'},
 'Cooke K6':{url:'https://cookeformula.com/',note:'External calculator. A documented v2024.01 API exists, but our synthetic connection test received HTTP 429; automatic calculation is not connected.',api:'https://cookeformula.com/api/v1/k6/v2024.01/preop'},
 'Hill-RBF 3.0':{url:'https://rbfcalculator.com/',note:'External calculator. Preserve any in-bounds / out-of-bounds warning from the provider.'},
 'Hoffer QST':{url:'https://hofferqst.com/',note:'External calculator. Uses its Hoffer pACD constant; do not substitute an A-constant or Holladay surgeon factor.'},
 'PEARL-DGS':{url:'https://iolsolver.com/',note:'External calculator. MIT-licensed optical toolbox audited: trained prediction model and lens-geometry assets are absent. Local PEARL-DGS calculations cannot run from that release alone.'}
};
export const escrsURL='https://iolcalculator.escrs.org/';
