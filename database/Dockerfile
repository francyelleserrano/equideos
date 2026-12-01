FROM alpine:latest

WORKDIR /database

COPY database.sqlite /database/database.sqlite

VOLUME ["/database"]

CMD ["tail", "-f", "/dev/null"]
