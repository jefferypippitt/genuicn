import { defineCatalog } from "@json-render/core";
import { schema } from "@json-render/react/schema";
import { candlestickCatalogEntry } from "@/features/candlestick/candlestick-catalog";
import { codeBlockCatalogEntry } from "@/features/code-block/code-block-catalog";
import { cardGroupCatalogEntry } from "@/features/chat/components/card-group";
import { diffCatalogEntry } from "@/features/diff/diff-catalog";
import { fileTreeCatalogEntry } from "@/features/file-tree/file-tree-catalog";
import { converterCatalogEntry } from "@/features/converter/converter-catalog";
import { newsCatalogEntry } from "@/features/news/news-catalog";
import { nflScoreboardCatalogEntry } from "@/features/nfl-scoreboard/nfl-scoreboard-catalog";
import { cryptoCatalogEntry } from "@/features/crypto/crypto-catalog";
import { forecastCatalogEntry } from "@/features/forecast/forecast-catalog";
import { boardingPassCatalogEntry } from "@/features/flights/flight-catalog";
import { nbaCupCatalogEntry } from "@/features/nba-cup/nba-cup-catalog";
import { playerCatalogEntry } from "@/features/player/player-catalog";
import { quoteCatalogEntry } from "@/features/quote/quote-catalog";
import { scoreboardCatalogEntry } from "@/features/scoreboard/scoreboard-catalog";
import { areaChartCatalogEntry } from "@/features/area-chart/area-chart-catalog";
import { barChartCatalogEntry } from "@/features/bar-chart/bar-chart-catalog";
import { pieChartCatalogEntry } from "@/features/pie-chart/pie-chart-catalog";
import { radarChartCatalogEntry } from "@/features/radar-chart/radar-chart-catalog";
import { radialChartCatalogEntry } from "@/features/radial-chart/radial-chart-catalog";
import { recipeCatalogEntry } from "@/features/recipe/recipe-catalog";
import { stackTraceCatalogEntry } from "@/features/stack-trace/stack-trace-catalog";
import { standingsCatalogEntry } from "@/features/standings/standings-catalog";
import { winProbabilityCatalogEntry } from "@/features/win-probability/win-probability-catalog";
import { terminalCatalogEntry } from "@/features/terminal/terminal-catalog";
import { weatherCatalogEntry } from "@/features/weather/weather-catalog";

export const catalog = defineCatalog(schema, {
  actions: {},
  components: {
    AreaChartCard: areaChartCatalogEntry,
    BarChartCard: barChartCatalogEntry,
    BoardingPass: boardingPassCatalogEntry,
    CandlestickCard: candlestickCatalogEntry,
    CardGroup: cardGroupCatalogEntry,
    CodeBlockCard: codeBlockCatalogEntry,
    ConverterCard: converterCatalogEntry,
    CryptoCard: cryptoCatalogEntry,
    DiffCard: diffCatalogEntry,
    FileTreeCard: fileTreeCatalogEntry,
    ForecastCard: forecastCatalogEntry,
    NbaCupCard: nbaCupCatalogEntry,
    NewsCard: newsCatalogEntry,
    NflScoreboardCard: nflScoreboardCatalogEntry,
    PieChartCard: pieChartCatalogEntry,
    PlayerCard: playerCatalogEntry,
    QuoteCard: quoteCatalogEntry,
    RadarChartCard: radarChartCatalogEntry,
    RadialChartCard: radialChartCatalogEntry,
    RecipeCard: recipeCatalogEntry,
    ScoreboardCard: scoreboardCatalogEntry,
    StackTraceCard: stackTraceCatalogEntry,
    StandingsCard: standingsCatalogEntry,
    TerminalCard: terminalCatalogEntry,
    WeatherCard: weatherCatalogEntry,
    WinProbabilityCard: winProbabilityCatalogEntry,
  },
});
