const mongoose = require('mongoose')

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: [true, 'username is required'],
    unique: true,
    minlength: [3, 'username must be at least 3 characters long']
  },
  name: String,
  passwordHash: String,
  blogs: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Blog'
    }
  ],
})

userSchema.set('toJSON', {
  transform: (document, returnedObject) => {
    return {
      blogs: returnedObject.blogs,
      username: returnedObject.username,
      name: returnedObject.name,
      id: returnedObject._id.toString()
    }
  }
})

const User = mongoose.model('User', userSchema)

module.exports = User