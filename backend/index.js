const express = require("express")
const dotenv = require("dotenv")

dotenv.config()

const path = require("path")


const connectDB = require("./Config/db")

const authRoute = require("./Route/authRoute")
const reportRoute = require("./Route/reportRoute")
const announcementRoute = require("./Route/announcementRoute")
const notificationRoute = require("./Route/notificationRoute")


const app = express()
app.use(express.json())
connectDB()

app.use("/api/auth", authRoute)
app.use("/Uploads", express.static(path.join(__dirname, "Uploads")))
app.use("/api/reports", reportRoute)
app.use("/api/announcements", announcementRoute)
app.use("/api/notifications", notificationRoute)


app.listen(process.env.Port,()=>{
    console.log("Server Running....")
})