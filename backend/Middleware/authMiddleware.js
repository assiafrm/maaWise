const jwt = require("jsonwebtoken")
const User = require("../Modal/UserModal")



const authMiddleware = async(req,res,next)=>{
    try{
        const authHeader = req.headers.authorization
        const token = authHeader && authHeader.startsWith("Bearer ") ? authHeader.split(" ")[1] : null
        if(!token){
            return res.status(401).json({msg :"no token found" })
        }

        const decoded = jwt.verify(token, process.env.JWT_Secret) 

        const user = await User.findById(decoded.id).select("-password")

         if (!user) {
         return res.status(401).json({ message: "User no longer exists" })
        }
    
        req.user= user

        next()

    }catch(err){
        res.status(401).json({
            message:"invalid token"
        })

    }
}

module.exports = authMiddleware