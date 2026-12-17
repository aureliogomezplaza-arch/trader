export const markets=Object.freeze([
 {id:'es',region:'España',index:'IBEX 35',symbol:'BME:LYXIB',fund:'Amundi IBEX 35 (LYXIB)',blurb:'Las grandes empresas de la bolsa española.',source:'https://es.tradingview.com/symbols/TVC-IBEX35/'},
 {id:'eu',region:'Europa',index:'EURO STOXX 50',symbol:'AMEX:FEZ',fund:'SPDR EURO STOXX 50 (FEZ)',blurb:'50 grandes empresas de la zona euro.',source:'https://es.tradingview.com/symbols/TVC-SX5E/'},
 {id:'us',region:'EE. UU.',index:'S&P 500',symbol:'AMEX:SPY',fund:'SPDR S&P 500 (SPY)',blurb:'500 grandes empresas de Estados Unidos.',source:'https://es.tradingview.com/symbols/SPX/'}
].map(Object.freeze));
// Nota editorial fechada. No se toma el porcentaje diario del widget como mensual.
export const regionReading=Object.freeze({
 es:Object.freeze({state:'Sesión cerrada',direction:'El IBEX cedió en la sesión. En la gráfica mensual, su fondo terminaba más abajo.',size:'Europa Press sitúa la sesión del IBEX en −0,13 %. Es el dato de ese cierre, no el del mes.',unknown:'No hay una cifra mensual del índice contrastada en esta lectura. La caída no dice qué pasará mañana.'}),
 eu:Object.freeze({state:'Sesión cerrada',direction:'Cierre europeo desigual: no todas las bolsas se movieron igual.',size:'La línea mensual del fondo de referencia terminaba más abajo. Es un fondo en dólares, no el cierre del índice en euros.',unknown:'Esta lectura no da un porcentaje mensual contrastado del índice. No deduzcas la magnitud solo por la pendiente.'}),
 us:Object.freeze({state:'Sesión aún abierta en la revisión',direction:'En la gráfica mensual consultada, el fondo del S&P 500 terminaba más abajo.',size:'El gráfico puede mostrar un cambio diario provisional; no es la variación de un mes.',unknown:'A las 20:10 aún no se conocía el cierre estadounidense. No es un dato actual de apertura o cierre.'})
});
export function chartUrl(id){
 const chart=markets.find(m=>m.id===id);
 if(!chart)throw new TypeError('Mercado no disponible');
 const url=new URL('https://www.tradingview-widget.com/embed-widget/mini-symbol-overview/?locale=es');
 url.hash=encodeURIComponent(JSON.stringify({symbol:chart.symbol,dateRange:'1M',locale:'es',colorTheme:'light',autosize:true,width:'100%',height:'100%',isTransparent:false,useLastSession:false}));
 return url.href;
}
