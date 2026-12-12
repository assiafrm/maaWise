const multer = require("multer")
const path = require("path")

const storage = multer.diskStorage({
    destination: (req,file,cb)=>{
        cb(null,"Uploads")
    },
    filename:(req,file,cb)=>{
        const uniqueName = Date.now() + path.extname(file.originalname)
        cb(null,uniqueName)
    }
})

const fileFilter = (req,file,cb)=>{
    const allowedtypes = [
        "image/jpg",
        "image/webp",
        "image/jpeg"
    ]
    if(allowedtypes.includes(file.mimetype)){
        cb(null,true)
    }
    else{
        cb(new Error("only images are allowed"))
    }
}

const uploadMiddleware = multer({
    storage,
    fileFilter
})



module.exports = {uploadMiddleware}