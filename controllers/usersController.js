const User = require('../models/User')
const Note = require('../models/Note')
const asyncHandler = require('express-async-handler');
const bcrypt = require('bcrypt');

//Get all users
//GET /users
//Private

const getAllUsers = asyncHandler(async(req,res) => {
    const users = await User.find().select('-password').lean()
    if(!users.length) {
        return res.status(400).json({ message: 'No users found'})
    }
    res.json(users)
})
// Create new users
//POST /users
//Private

const createNewUser = asyncHandler(async(req,res) => {
    const { username, password, roles } = req.body;
    
    //confirm data
    if(!username || !password || !Array.isArray(roles) || !roles.length) {
        return res.status(400).json({ message: 'All fields are required!'})
    }

    //check for duplicate 
    const duplicate = await User.findOne({ username }).lean().exec()

    if(duplicate) {
        return res.status(409).json({ message: 'Duplicate username!'})
    }

    //Hash password
    const hashedPassword = await bcrypt.hash(password, 10) //salt rounds
    
    const userObject = { username, "password": hashedPassword, roles}

    //create and store new user
    const user = await User.create(userObject)
    
    if(user) { //created
        res.status(201).json({ message: `New user ${username} created`})

    } else {
        res.status(400).json({ message: 'Invalid user data recieved!'})
    }
})
//Update users
//PATCH /users
//Private

const updateUser = asyncHandler(async(req,res) => {
    const { id, username, roles, active, password } = req.body;

    //confirm data
    if(!id || !username || !Array.isArray(roles) || !roles.length || typeof active !== 'boolean') {
        return res.status(400).json({ message: 'All fields are required! '})
    }

    const user = await User.findById(id).exec();

    if(!user) {
        return res.status(400).json({ message: 'User not found! '})
    }

    //check for duplicate
    const duplicate = await User.findOne({ username }).lean().exec();
    //Allow updates to the original user
    if(duplicate && duplicate?._id.toHexString() !== id) {
        return res.status(409).json({ message: 'Duplicate username'});
    }

    user.username = username;
    user.roles = roles;
    user.active = active;

    if(password) {
        //hashing password
        user.password = await bcrypt.hash(password, 10) //salt rounds
    }

    const updatedUser = await user.save();

    res.json({ message: `${updatedUser.username} updated!`})
})
// Delete users
//DELETE /users
//Private

const deleteUser = asyncHandler(async(req,res) => {
    const { id } = req.body;

    if(!id) {
        return res.status(400).json({ message: 'User id required! '})
    }

    const note = await Note.findOne({ user: id }).lean().exec();
    if(note) {
        return res.status(400).json({ message: 'User has assigned notes!'});
    }
    
    const user = await User.findById(id).exec()

    if(!user) {
        return res.status(400).json({ message: 'User not found! '});
    }
    
    const reply = `Username ${user.username} with ID ${user._id} deleted`

    res.json(reply);
})

module.exports = {getAllUsers, createNewUser, updateUser, deleteUser};