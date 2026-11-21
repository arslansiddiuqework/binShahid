#!/bin/sh
# Healthcheck for the dev MongoDB: initialises the single-node replica set `rs0` on first run
# (transactions need a replica set) and reports healthy once it has a primary.
mongosh --quiet --eval '
  try { const s = rs.status(); quit(s.myState === 1 ? 0 : 1); }
  catch (e) { rs.initiate({ _id: "rs0", members: [{ _id: 0, host: "mongo:27017" }] }); quit(1); }
'
