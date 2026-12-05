import mongoose from "mongoose";

export default async function connectDB() {

    try {

        await mongoose.connect(process.env.MONGO_URI);
        console.log("Mongoose Connected");
    }
    catch(error){

        console.error("MongoDB connection failed:", error.message);
        process.exit(1);
        //stops app if the db is unreachable

    }
    
}