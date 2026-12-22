# ShopSphere
MEAN stack e-commerce: Angular, Express, Node.js, MongoDB, JWT, Docker.

## Features
Register and login, search and category filters, cart, wishlist,
cash on delivery orders, admin dashboard.

## Run
    echo "JWT_SECRET=$(openssl rand -hex 32)" > .env
    sudo docker-compose up -d
    sudo docker-compose exec api node seed.js   # first time only; replaces products

    cd shop-ui
    npm install
    npx ng serve --proxy-config proxy.conf.json

Open http://localhost:4200
