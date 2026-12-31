# shibot

Track a ship with a simple Telegram interface. This consists of two node scripts, one that tracks a ship, another one running a very simple Telegram bot that answers to the command `\donde`, *where* is the ship.

## Installation

Not available, for the time being, from any module repository. So you will need to clone this

```shell
# GitHub official CLI
gh repo clone JJ/shibot

# vanilla git
git clone git@github.com:JJ/shibot.git
```

Then

```shell
cd shibot
npm ci
```

To install required dependencies. This will help you develop, but keep on reading for actually running it.

## Running the scripts

We are using 3 APIs here, you'll have to obtain keys for all of them

* [Geoapify](https://www.geoapify.com/geocoding-api)
* [Telegram](https://core.telegram.org/api)
* [AISStream](https://aisstream.io/documentation)

Save them in a `.env` file (remember, *never* add this to your repo, even if it's private; it's in the `.gitignore` file, so unless you do it on purpose, you're safe):

```shell
BRBSTR_TOKEN=<Telegram bot token issued by The BotFather>
GEOAPIFY_API_KEY=<GeoAPIfy API key>
AISSTREAM_API_KEY=<AISStream API key>
```

Check [`dot.env`](dot.env) as an example.

## Running with Docker

Build the image:

```shell
docker build -t shibot .
```

The tracker also requires `SHIP_NAME` (used by `script/track-position.js`). Run both the tracker and the Telegram bot in a single container by passing all four environment variables:

```shell
docker run --rm \
  -e BRBSTR_TOKEN=<Telegram bot token> \
  -e GEOAPIFY_API_KEY=<Geoapify API key> \
  -e AISSTREAM_API_KEY=<AISStream API key> \
  -e SHIP_NAME=<ship name to track> \
  shibot
```

Or pass them via an `.env` file containing those four variables:

```shell
docker run --rm --env-file .env shibot
```

To run the tracker and bot as separate containers sharing the position file, override the command and mount the same `ship-position.json` into both containers:

```shell
docker run --rm --env-file .env \
  -v "$(pwd)/ship-position.json:/app/ship-position.json" \
  shibot node script/track-position.js

docker run --rm --env-file .env \
  -v "$(pwd)/ship-position.json:/app/ship-position.json" \
  shibot node script/run-bot.js
```

To use another bounding box file (for example `data/greek-islands.json`), pass it as an argument to `script/track-position.js`:

```shell
docker run --rm --env-file .env \
  -v "$(pwd)/ship-position.json:/app/ship-position.json" \
  shibot node script/track-position.js data/greek-islands.json
```

## More info

Check out the [presentation at Tech, Talk & Tapas 2023](preso/index.html)

## See also

[`aisstreamer`](https://www.npmjs.com/package/aisstreamer) is a node.js library
that spins off the tracking part of this application. Check it out.

## LICENSE

(c) JJ Merelo, 2023

Released under the [GPL v3.0 license](LICENSE).
