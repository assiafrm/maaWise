const express = require("express")
const dotenv = require("dotenv")

dotenv.config()

const path = require("path")


const connectDB = require("./Config/db")

const authRoute = require("./Route/authRoute")


const app = express()
app.use(express.json())
connectDB()

app.use("/api/auth", authRoute)


app.listen(process.env.Port,()=>{
    console.log("Server Running....")
})