export type ChannelId = 'economy' | 'tax' | 'institutions'

export const CHANNEL_NAME: Record<ChannelId, string> = {
  economy: 'Экономика',
  tax: 'Налоги и подотчётность',
  institutions: 'Институты',
}

/**
 * Which channel each indicator of the 2016 thesis tests. Taken from the
 * mechanism of the work behind its expected sign (column `refs` in
 * data/manual/resource-curse-indicators.csv), not from the thesis's own
 * groups (ВВП, валюта, налоги, внешний сектор).
 */
export const INDICATOR_CHANNEL: Record<string, ChannelId> = {
  gdp: 'economy', // Collier & Goderis 2012: a boom lifts output in the short run
  growth: 'economy',
  gdppc: 'economy',
  kzt: 'economy', // Chen & Rogoff 2003: the exchange rate follows the commodity price
  fdi: 'economy', // Poelhekke & van der Ploeg 2013: resource FDI crowds out the rest
  infl: 'economy', // Corden & Neary 1982 and the 2015 float
  wages: 'economy', // Corden & Neary 1982: spending effect lifts wages
  exp: 'economy',
  imp: 'economy', // Spatafora & Warner 1995: terms of trade lift investment and consumption
  res: 'economy', // Aizenman et al. 2012, World Bank 2015: reserves cushion the exchange rate
  tax: 'tax', // Bornhorst et al. 2009: oil revenue replaces other taxes
  pit: 'tax', // Crivelli & Gupta 2014
  debt: 'tax', // IMF 2020, Arezki & Brückner 2012: booms cut debt, not in autocracies
  cpi: 'institutions', // Arezki & Brückner 2011: oil rents raise corruption
  mil: 'institutions', // Cotet & Tsui 2013: oil raises military spending in autocracies
}
