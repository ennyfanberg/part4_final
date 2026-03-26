const mongoose = require('mongoose')

const blogSchema = new mongoose.Schema({
  author: String,
  url: {
    type: String,
    required: true
  },
  title: {
    type: String,
    required: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  likes: {
    type: Number,
    default: 0
  }
})

blogSchema.set('toJSON', {
  transform: (document, returnedObject) => {
    return {
      url: returnedObject.url,
      title: returnedObject.title,
      author: returnedObject.author,
      user: returnedObject.user,
      likes: returnedObject.likes,
      id: returnedObject._id.toString()
    }
  }
})

module.exports = mongoose.model('Blog', blogSchema)

