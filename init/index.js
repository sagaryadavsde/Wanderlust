const mongoose = require("mongoose");
const initData = require("./data.js");
const Listing = require("../models/listing.js");

main().then(async () =>{
    console.log("Connected to DB....")
    await initDB();
    console.log("Database Initialized");
        mongoose.connection.close();
})
async function main() {
    await mongoose.connect('mongodb://127.0.0.1:27017/wanderlust');

}

const initDB = async () => {
    await Listing.deleteMany({});
    await Listing.insertMany(initData.data);
}
