# Models

Each night the site's models predict how S&P 500 stocks and their options will do. One of
them, tables-minutes, predicts every 5 minutes of the trading day instead. Once a month,
tables-housing predicts how each ZIP code's home value will change. Each Monday night,
linear-flood-alerts predicts how many flood alerts each state will have in the week that
starts the following Monday. Each night, two refiner models predict whether oil refiners'
stocks go up over the next 20 trading days, from flood alerts where the refineries are.
Each night, formula-chip-equipment says whether to buy the stocks of four makers of chip
equipment on the next trading day. After each trading day, three VIX models say whether
the VIX will close higher 5 and 20 trading days later.
[/model](https://www.jefflevesque.com/model) shows how well they do it.

Each model is one of six types: a graph neural network, a recurrent neural network, a
linear regression, a formula, an MLP, which is a plain neural network, or boosted trees.
There are more graph neural networks than any other type. On /model, the Model type filter
shows or hides each type's models.

Each model also has a category, Finance or Weather, shown in a badge after its type.
linear-flood-alerts is the one Weather model. On /model, the Category filter shows or
hides each category's models.

## The stock models

Each night, every stock model but [tables-gnn-prices](#the-prices-model) makes three
predictions for each of the roughly 500 stocks in the S&P 500, for each of its holds:

- **Up or down:** the chance its price is higher at the end of the hold than at 9:40 AM.
- **Beats the average stock:** the chance it does better than the average of all S&P 500
  stocks over the same hold.
- **How far it moves:** how big the move is, up or down, compared with how much the
  stock's options expected it to move. The model gives a low, a middle and a high guess.

It also ranks its top 10 for each hold: the 10 stocks it's surest will go up. Top 10 gain
on /model is what buying those 10 at 9:40 AM and selling them at the end of the hold
made, after the gap between the buy and sell prices.

**Its holds:** each starts at 9:40 AM on the next trading day, and is graded on its own,
against its own baseline.

<div class="full-width" markdown>

| Hold | Ends | Graded |
|---|---|---|
| 1 day | 3:40 PM the same day | the next trading day |
| 5 days | 3:40 PM 5 trading days later | 6 trading days after the prediction |
| 20 days | 3:40 PM 20 trading days later | 21 trading days after the prediction |

</div>

The 1-day hold is the prediction the stock models have always made. The 5 and 20-day
holds run over the same days as the options models' holds.

**Combined** is the average of a day's three holds. It can only be worked out once the
20-day hold is graded, so it runs about a month behind. The top 10 has no Combined: a
20-day gain and a 1-day gain aren't the same kind of number.

The longer holds are new. If every trading day is built, the 5-day hold switches on with
the retrain on Saturday, Oct 31, 2026, and its first grades come in on Nov 11. The 20-day
hold switches on with the retrain on Saturday, Nov 21, and its first grades, with the
first Combined, come in on Dec 24. Until then, they have no grades to show.

**Why a new version is judged on the 1-day hold:** a new version replaces the live one
only if it beats the baseline on recent test days. Those days' 5 and 20-day holds haven't
ended yet, so only their 1-day grades are known. The longer holds are judged later, on the
days the model really predicted, by the checks below.

**Its baseline:** the numbers the model is compared against. Every stock gets the same
ones:

- **Up or down:** the share of stocks that went up in the train split. If that's 52%,
  every stock gets a 52% chance of going up.
- **Beats the average stock:** every stock gets 50%, always.
- **How far it moves:** from the train split's moves. The low guess is a small move: only
  1 in 10 moves were smaller. The middle guess is the middle move. The high guess is a big
  move: only 1 in 10 were bigger.

For the top 10: 10 stocks picked at random. The 5-day and 20-day holds each get their own
numbers, from how stocks did over 5 or 20 days.

## The options models

For each of those stocks' options, an options model predicts the chance it makes money if
bought at 9:40 AM the next trading day and held 1, 5 or 20 trading days, then sold at
3:40 PM, after the gap between the buy and sell prices. Its picks are on a page of their
own, for signed-in readers.

**Its baseline:** how often similar options made money in its train split: the same
hold, call or put, about as far in or out of the money, and a similar time to expiry.
For the top 10, what 10 random options made.

## The pairs models

tables-pairs, tables-pairs-trained and tables-pairs-lstm each pick 10 pairs a night. A
pair is a call and a put on the same stock, with the same strike, close to the stock's
price, and the same expiration, about 65 days away. Bought together, they make money
when the stock moves far enough, up or down.

The three differ only in how they judge a stock's usual move. They run side by side, so
that their records show which is worth keeping:

- **tables-pairs** uses a formula. It learns nothing, so it never gets a new version.
- **tables-pairs-trained** adds a linear regression, learned from about two years of
  daily prices. It learns again each week.
- **tables-pairs-lstm** adds a recurrent neural network instead, which reads each stock's
  last 250 days of moves in order. It learns from the same two years of daily prices,
  again each week.

**How it picks:** options are priced for a certain size of daily move. The model compares
that with how far the stock moved on an average day over the last year. The further the
usual move is above the priced one, the better the pair. It ranks the 100 pairs with the
smallest gap between the buy and sell prices, and picks the 10 best. The two trained
models also adjust each stock's usual move by what they learned.

**Its holds:** each pair is bought at the 9:40 AM ask on the next trading day and sold at
the 3:40 PM bid. Each hold is graded on its own, against its own baseline.

<div class="full-width" markdown>

| Hold | Ends | Graded |
|---|---|---|
| 20 days | 3:40 PM 20 trading days later | 21 trading days after the prediction |
| 30 days | 3:40 PM 30 trading days later | 31 trading days after the prediction |

</div>

The pairs are the same for both holds. There's no 1 or 5-day hold, and no Combined.

**Its scores,** each beside its baseline, the numbers the model is compared against:

- **Top 10 right:** how many of the night's 10 best pairs did better than the middle one
  of its 100. Picking at random gets 5 of 10 right, so that's its baseline.
- **Top 10 gain:** what those 10 gained on average, after the gap between the buy and
  sell prices. Its baseline is what all 100 made.
- **Top 10 wins:** how many of the 10 made money. Its baseline is how many of any 10 did.
- **Loss:** how far off its chances were. Lower is better, and a coin flip scores 0.693.

/model opens its list on Top 10 right, the easiest of the four to read. A pairs model is
compared only with the other pairs models.

**When it goes live:** it has to beat a coin flip on both holds, over the newest 20
nights with results. It's taken down when it stays behind on either hold. The two
trained models' weekly versions are checked the same way. A formula doesn't change, so
tables-pairs is checked again only after a take-down, and it has no alarm.

**Their pages:** a model's first 20-day result comes in 21 trading days after the night it
went live, and its first 30-day result 31. Until both holds have one, its page shows how
its picks would have done on the nights before it went live. It closes with how the model
works. The two trained models' pages also show their weekly
attempts, and set them beside tables-pairs, to show what the training adds.

Each night's 10 best pairs are on a page of their own, for signed-in readers: what to
buy, the move its options are priced for beside the move the stock usually makes, and
the chance it does better than the middle pair. Only an admin sees a pair's cost and its
stock's price. You can look up any other stock's pair there too. They're the model's
guesses, not trading advice.

## The rates models

tables-gnn-rates is the stock model tables-gnn plus three rates: the 30-year and 15-year
mortgage rates and the prime rate. tables-options-rates is the options model
tables-options plus the same three. Each rate comes as its level, its change over 1 week
and its change over 4 weeks. Predictions use the prime rate from two business days back.

A rates model's version reads the rates only after a full retrain whose training days
include at least 5 days that have them. Until then it predicts without them.

A rates model's page shows how it did against the model without the rates, how each
night's new version scored with and without them, and the rates it reads.

## The prices model

tables-gnn-prices predicts one thing about each S&P 500 stock: how big its move will be
from 9:40 AM to 3:40 PM on the next trading day. It doesn't say which way the stock goes,
so it has no top 10. It guesses the size from each stock's daily prices with a linear
regression, then averages its guess with tables-gnn's.

**Its hold:** 1 day. It has no 5 or 20-day hold, and no Combined.

**Its loss** adds up the same three scores as the other stock models' does: up or down,
beating the average stock, and the size of the move. It predicts only the last, so for the
other two it uses the baseline's.

**Its new versions:** one a week, after the week's last trading day, built from scratch.
Each one trains on 400 days, validates on the 100 after them, and is tested on the newest
3 with results. It isn't fine-tuned.

Its page sets it beside tables-gnn, to show what the daily prices add.

## The 5-minute model

tables-minutes predicts all through the trading day: every 5 minutes, from 9:35 AM to
3:55 PM. Each time, it makes two predictions for each S&P 500 stock, for each of its
holds:

- **Up or down:** the chance its price is higher at the end of the hold.
- **Beats the average stock:** the chance it does better than the average of all S&P 500
  stocks over the same hold.

It doesn't predict how far a stock moves, as the stock models do, so its loss adds up two
scores, not three.

It also ranks its top 10 each time, for each hold: the 10 stocks it's surest will go up.
Top 10 gain is what buying those 10 right then and selling them at the end of the hold
made, after the gap between the buy and sell prices.

**Its holds:** 5, 15 and 30 minutes. Each one has to end by 4 PM, when the market closes,
so the last 15-minute prediction is made at 3:45 PM and the last 30-minute one at 3:30 PM.
All three are graded together, once the day's prices are in. It has no Combined.

Each night's new version is judged on the 5-minute hold alone.

## The refiner models

mlp-refinery-floods and gnn-refinery-floods read new flood alerts in the counties where
oil refineries are. Each night, they predict whether their picks go up or down over 20
trading days. They say only which way, not how far.

- **mlp-refinery-floods,** an MLP, reads Texas, Louisiana, California and Illinois. Its
  picks are Valero, and five refiners averaged: Exxon Mobil, Chevron, Valero, Marathon
  Petroleum and Phillips 66.
- **gnn-refinery-floods,** a graph neural network, reads all 48 contiguous states, each
  joined to the states it borders. Its one pick is Valero.

**What it reads:** each day, the share of each state's oil refining capacity in counties
that got a new flood alert that day. It adds each state's shares up over five stretches:
that day, and 1 to 6, 7 to 13, 14 to 29 and 30 to 89 days back. A state with no
refineries reads 0. It reads the time of year too.

**Its hold:** each pick is bought at the 9:40 AM ask on the next trading day and sold at
the 3:40 PM bid 20 trading days later. The five refiners are each bought and sold this
way, and their five moves averaged.

**Without the floods:** each model also trains a copy of itself with every flood number
set to 0. On a night the model gives a higher chance of going up than its copy does, the
floods pushed its call toward up; otherwise, toward down. The copy isn't a model of its
own on the site.

**Its scores,** each over the last 20 scored nights, and over both picks for
mlp-refinery-floods:

- **Loss:** how far off its chances of going up were. Lower is better, and a 50% chance on
  every pick scores 0.693.
- **Up/down AUC:** how well its chances rank the calls that went up above the ones that
  went down. 0.5 is a coin flip, and higher is better.
- **Up/down accuracy:** the percent of its calls that were right. Higher is better.

**Its baseline,** the numbers the model is compared against: for Loss and Up/down AUC, the
same model trained without the floods; for Up/down accuracy, always calling up, which is
right as often as the picks went up.

**Each pick's figures,** over every scored night: how often it was called right, beside
always up, and how often it went up on the nights the floods pushed the call toward up,
beside the other nights.

**Separate windows:** nights next to each other share most of their 20 days, so 100
scored nights make only 5 separate 20-day windows. About 12 fit in a year, so a model's
figures take about a year to mean much.

**When a result comes in:** on the sell day, about 21 trading days after the night, once
that day's prices are in. For a call made the night of Monday, Dec 21, 2026, the pick is
bought on Tuesday, Dec 22, and sold on Friday, Jan 22, 2027, and the call is scored that
night.

**When it goes live:** on the first night of each month, each model is trained again from
scratch, on every day from 2008 on with a result in, and the new version goes live at
once. Its loss on its validation days is shown beside its no-floods copy's, but it
doesn't have to beat anything to go live.

**Why there's no test:** each pick passed a check before the models started. The check ran
over every year from 2012 to 2026, each year predicted by a version that learned only from
the days before it. Since then, each new version goes live on a schedule, and the models
are judged by their calls on new nights.

The newest night's calls are on the model's page, for signed-in readers: each pick's
call, its chance of going up beside the no-floods copy's, and which way the floods pushed
it. They're the model's guesses, not trading advice.

## The chip equipment model

Each night, formula-chip-equipment says whether to buy the stocks of four makers of chip
equipment on the next trading day: Applied Materials, KLA, Lam Research and Teradyne. It's
one call for all four. When it says to buy them, that's a buy call.

**Its holds:** 3, 5 and 20 trading days. The four are bought at 9:40 AM at the ask, the
price a buyer pays. They're sold 3, 5 or 20 trading days later, at 3:40 PM at the bid, the
price a seller gets. A call says when to buy, not when to sell, so each one has three
results, and the buy calls are the same on every hold. The longer the hold, the fewer
separate trades it has, and the longer it takes to judge. So the 3-day hold comes first on
the model's page.

**Its two scores,** worked out on each hold. Higher is better:

- **Gain per buy call:** what the four made, on average, after a buy call.
- **Buy calls that made money:** the share of its buy calls after which the four,
  averaged, made money.

**Its baseline,** the numbers the model is compared against: the same two scores for
buying the four every night, with a buy call or without one.

**Every night counts:** buy calls can be few and far between, so the scores and the
baseline take in every scored night since the model started, not just the last 20. Nights
next to each other share most of their days, so the page also counts the separate trades.
A trade counts as separate when it's bought after the last one counted was sold.

**When a result comes in:** on the night of the sell day. For the model's first night,
Monday, Dec 28, 2026, the buy day is Tuesday, Dec 29, and the sell days are Monday, Jan 4,
Wednesday, Jan 6, and Thursday, Jan 28, 2027. Weekends and market holidays aren't trading
days.

**Call options:** on 20 days, each call is also scored with a call option on each of the
four, in place of its shares. The stock is already above the option's strike, and the
option has about two months left. It's bought and sold at the same times as the shares,
and its gain is a share of what it cost. A call option costs less than its stock and moves
much more, up and down. It can lose all it cost. This is a second number beside the
shares' result: the two scores above are the shares'. On 20 days the model's page also
shows the average gain of one call option on each stock, on the buy calls and on every
night.

**Why it never trains:** it's a formula, so nothing in it is learned from data. It's never
taken down, and it never gets a new version, so it has no alarm. A change to it would be a
new model with its own name.

**"Before it started":** this part of the page is a test on past years, not the model's
own calls. For each hold, in all and by year, it shows how many separate trades the model
would have made, what each made on average after costs, and how many made money, beside
buying the four every morning. It also sets the test beside copies of itself. A copy is
the same test with its dates mixed up, so whatever it makes is luck. The page says how
many copies did as well, and the limit: the fewer, the better. On every hold the test is
with the shares: there are no option prices from those years. The test isn't part of the
scores, and it can't say how the model's calls will do.

The newest call is on the model's page, for signed-in readers: whether to buy the four,
and if so, when to buy and sell them. A buy call also comes with a call option on each of
the four, to buy instead and hold 20 trading days: its strike and the day it expires, or
that the stock has none that night. Only an admin sees what a call option costs. Every
call is the model's guess, not trading advice.

## The VIX models

The VIX measures how much the S&P 500 is expected to move, up or down, over the next 30
days. After each trading day, three models each say whether the VIX will close higher 5
and 20 trading days later than it closed that day:

- **trees-vix** and **mlp-vix** say up or down every night, each with its chance that the
  VIX closes higher.
- **formula-vix** says up on some nights, about 29 a year on past years, and makes no call
  on the others. It never says down, and it gives no chance.

**Their holds:** 5 and 20 trading days, counted from the night of the call, as nothing is
bought. Each hold is scored on its own. The 5-day one is judged sooner, so it comes first
on the models' pages.

**Their score,** up/down accuracy: the share of a model's calls that were right, over
every scored night since it started, not just the last 20. Higher is better. A night the
VIX closes exactly where it was doesn't count, nor does a night without a call.

**Their baseline,** the numbers they're compared against: one simple guess, the same for
all three models, scored on the same nights.

**When a result comes in:** on the night the hold ends. For the models' first night,
Monday, Jan 4, 2027, that's Monday, Jan 11, and Tuesday, Feb 2. Weekends and market
holidays aren't trading days.

**Comparing them:** each model's score is over its own calls, and formula-vix makes far
fewer. So a comparison on /model counts only the nights when every model in it made a
call. Under the chart, it sets them side by side on past years too.

**When they're retrained:** trees-vix and mlp-vix are built from scratch on the first night
of each month, and the new version always goes live. formula-vix is a formula, so nothing
in it is learned from data, and it never trains. None of the three is ever taken down, and
none has an alarm.

**"Before it started":** this part of each model's page is a test on past years, 1996 to
2026, not the model's own calls. For each hold, in all and by year, it shows the share of
calls that were right, beside the baseline's. For trees-vix and mlp-vix, each month was
called by a version that had learned only from the months before it. The test isn't part of
the scores, and it can't say how the models' calls will do.

Nights next to each other share most of their days. On 20 days, only about 12 results a
year don't overlap, so it takes years to tell a good model from a lucky one.

The newest night's calls are on each model's page, for signed-in readers. They're the
model's guesses, not trading advice.

## The home values model

Once a month, tables-housing predicts how much each ZIP code's home value will change.
Its predictions for each ZIP code are on a page of their own, for signed-in readers.

**Its holds:** 1, 3 and 12 months, each starting from the housing market's home values
for a month. A housing market month counts from the 20th of the next month: October 2026
from Nov 20, 2026. A hold is graded once its last month counts.

## The weather model

linear-flood-alerts predicts how many flood alerts each of the 48 contiguous states will
have, one week at a time. It counts one alert for each event in each county or
forecast zone.

**Which week it predicts:** each Monday night, it learns from the alerts through the
Sunday before, and predicts the Monday-to-Sunday week that starts the following Monday.
Its weeks are in UTC. The run on Monday night, Dec 21, 2026, reads the alerts through
Sunday, Dec 20, and predicts Dec 28 – Jan 3.

**When it's graded:** once that week is over, by the next Monday night's run, two weeks
after the prediction. The prediction for Dec 28 – Jan 3 is graded on Monday night, Jan 4.

Its first run is early Saturday, Dec 19, 2026, the night of Friday, Dec 18. It predicts
Dec 21 – Dec 27, and that week is graded on Monday night, Dec 28.

**Its loss:** how far its predicted counts were from the real ones, over the 48 states.
Lower is better. Its score averages its last 13 graded weeks, and it's New until it
has 13.

**Its baseline:** each week, the usual count for that week of the year or last week's
count, whichever was closer to the real counts. Like every other model, it's shown
against this one baseline.

**NOAA's outlook:** it comes in format 15 of the [model API](../api/model.md). The model's
row and page show nothing of NOAA's until the model's summary has NOAA's loss as a number,
`averages.noaa.loss`. From then on, they also show how the model did against NOAA's
week-2 hazards outlook. The model uses alerts up to Sunday and predicts the
Monday-to-Sunday week that starts 8 days later. NOAA's outlook here is the one it issues
the next day, Monday, for days 8 to 14 ahead: that week's Tuesday to the Monday after. So
NOAA has seen one more day of weather than the model. A week with no outlook is left out
of that comparison.

**How NOAA's count is made:** NOAA's outlook marks areas on a map, not counts. To score it
the same way as the model, each state's NOAA areas are turned into a count by a straight
line fitted on NOAA's past outlooks since 2011. It's the same kind of straight line as the
model.

Its page shows each graded week against the baseline, and against NOAA's outlook once
it's there. Its newest prediction for each state is on its page too, for signed-in
readers: the predicted count beside the state's usual count for that week of the year
and last week's count. Once NOAA's outlook is there, it also shows NOAA's risk for each
state: the strongest area NOAA marks on any part of the state, in NOAA's words.

From format 15 of the model API, signed-in readers can also see each state's weeks below
the newest prediction, once they're over: what the model predicted beside what actually
happened, and NOAA's count once it's there. There's no score for one state. One state's
weeks are too few and too spiky to score on their own, and most states have no flood
alert in most weeks. The model's score is the one for all 48 states together.

## What they read

Each night the stock, options and 5-minute models read the day's
[knowledge graph](https://www.jefflevesque.com/graph), built from the
[data this site collects](https://www.jefflevesque.com/stream).

tables-gnn-prices also reads each stock's daily prices, going back about two years.
tables-minutes also reads each stock's prices by the minute, all through the trading day.

tables-housing reads the housing market's numbers and the rates from the data this site
collects, not the knowledge graph.

The two refiner models read flood alerts and the refineries' capacity, not the knowledge
graph.

**Credits:**

- Home values: housing market
- Mortgage rates: the CFPB. Prime rate: the Federal Reserve.
- Flood alerts: the National Weather Service. Refineries and their capacity: the EIA's
  yearly refinery capacity report.

## How they're graded, and the baseline

Each model is compared with a baseline. For the stock, options and 5-minute models, it's
made from the train split only, the same days the model learns from. Both are then graded
on the same test days, which aren't in the train split.

**The model:**

1. Learns from the train split.
2. On a test day, gives each ticker its own number: Apple 60% up, Tesla 45% up, and so on.
3. Is graded against what really happened that day: a loss of 1.712.

**The baseline (it learns nothing):**

1. Takes one average from the train split: say 52% of tickers went up.
2. On the same test day, gives every ticker that same number: 52%.
3. Is graded against what really happened that day, the same way: a loss of 1.648.

**Why it's used:** a loss of 1.712 on its own tells you nothing. Is that good or bad?
Comparing it to "52% for every ticker" tells you. If a model can't beat the plain
average, it didn't learn anything useful from the data. Here it didn't: lower is better,
and 1.712 is worse than 1.648. These are tables-gnn's real numbers from Oct 21, 2026.

On /model, ▲ beside a score means the model beat the baseline, and ▼ means it didn't.

**tables-housing's loss:** how far the predicted change was from the real one, averaged
over the ZIP codes, as a log change. 0.0042 means off by about 0.42% of the home value.
Lower is better. It's set beside two simple guesses: no change, and last month's change
carried forward.

## How a new version is trained

Each night the trainer makes a new version of every model but twelve:
[tables-gnn-prices](#the-prices-model) and two of the [pairs models](#the-pairs-models)
get one a week, [linear-flood-alerts](#the-weather-model) one each Monday night,
tables-housing, the two [refiner models](#the-refiner-models) and two of the
[VIX models](#the-vix-models) one a month, and three formulas, tables-pairs,
[formula-chip-equipment](#the-chip-equipment-model) and formula-vix, none. Each version
but a pairs model's, linear-flood-alerts', a refiner model's, formula-chip-equipment's or
a VIX model's is tested on the newest 3 days with results, or the newest 3 months for
tables-housing, and never trains on them. A version that beats the baseline on them goes
live and makes the next predictions. Where a model's page shows its attempts, the panel
under them says how each version started.

**Nightly update** ("Started from the version that took over Thu Oct 29."): most nights.
It starts with the live version's weights, the numbers that version learned, and keeps
training them, for up to 50 epochs (passes over its days). Its validation days are the 3
trading days right before the test days. It trains on the newest day before those, plus 15
to 20 older days picked at random from the latest 100 with results. It's scored on its
validation days after each epoch, and stops once that score stops getting better. Before
Dec 4, 2026, its validation days were 3 older days picked at random.

**Weekly full retrain** ("Built from scratch."): Saturdays. It starts over with new
weights, for up to 500 epochs. It uses the latest 100 days with results, less the 3 test
days. Its validation days are the newest 3 of those, and it trains on the rest. For a
model updated each night, the first version is built this way too.

While a model is young, it has fewer older days than a nightly update picks, so the
update trains on all of them, and its days look like a weekly retrain's. Days with
incomplete data are skipped either way.

**Fine-tuning:** once a new version beats the baseline, it trains for 5 more epochs on its
3 test days, plus 3 older days it already trained on, picked at random. That way the
version that goes live has learned the newest days. Then it's scored on its validation
days again. If it does more than 0.005 worse there, the version from before the
fine-tune goes live instead.

The next night's update starts from the live version as it was before its fine-tune. The
fine-tune learned days the next night tests on, and a version is never tested on days it
learned.

**Monthly retrain:** tables-housing gets a new version once a month, built from scratch
on the first nightly run after a new housing market month counts. It's never fine-tuned.
It goes live if, on its 3 test months, its 1-month loss beats both simple guesses and it
doesn't give every ZIP code the same prediction. For its first version, made from October
2026's values, the 1-month hold trains on Apr 2016 – Mar 2026, validates on Apr–Jun 2026,
and is tested on Jul–Sep 2026.

**The pairs models' weekly versions:** tables-pairs-trained and tables-pairs-lstm each make
one a week. It's tested on both holds, each on its newest 20 nights whose results are in,
and goes live if it beats a coin flip on both. tables-pairs never gets a new version.

**The weather model's weekly versions:** linear-flood-alerts gets one each Monday night.
It goes live if its loss on its test weeks beats its baseline.

**The refiner models' monthly versions:** each is built from scratch on the first night of
each month, and goes live at once, with no test to pass. It's never fine-tuned.

**The VIX models' monthly versions:** trees-vix and mlp-vix each get one, built from
scratch on the first night of each month. It always goes live, with no test to pass.
formula-vix never gets a new version.

## When a model is taken down

Every night the trainer checks each stock, options and pairs model against its baseline,
looking back three ways: each day on its own, the average of the last 5 days, and the
average of the last 20 days. If the model keeps doing worse than its baseline, its live
version is taken down, and it predicts nothing until a new version beats the baseline.
/model then shows it as Behind baseline.

- Each day: worse 5 days in a row.
- The 5-day average: worse 10 days in a row.
- The 20-day average: worse 5 days in a row.

These checks run on each of a model's holds. If any hold keeps doing worse than its
baseline, the live version is taken down. tables-minutes is checked on its 5-minute hold
alone.

A live version is also taken down if it went live without beating its baseline, or if its
track record shows nothing better than the baseline. A model's page says which of these
took it down.

tables-housing is never taken down, because these checks count trading days. Nor are
linear-flood-alerts, the two refiner models, formula-chip-equipment and the three VIX
models.

## New models

A model is New until it has 20 graded days, and its pill counts them: "New · day 5 of
20". Until then its scores are averages of the days it has, so they can swing a lot.

formula-chip-equipment is New until it has 20 nights with a 3-day result, though its
scores always take in every scored night.

Each VIX model is New until it has 20 nights with a 5-day result, with a call or without
one. Its score always takes in every scored night too.

tables-housing is New until it has 12 graded months, and its pill counts them: "New ·
month 5 of 12".

linear-flood-alerts is New until it has 13 graded weeks, and its pill counts them: "New ·
week 4 of 13". Until then, its scores average the weeks it has.
