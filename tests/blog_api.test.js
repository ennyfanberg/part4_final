const { test, after, beforeEach, describe } = require('node:test')
const mongoose = require('mongoose')
const supertest = require('supertest')
const helper = require('./test_helper')
const User = require('../models/user')

const app = require('../app')
const Blog = require('../models/blog')

const api = supertest(app)

let token

beforeEach(async () => {
  await Blog.deleteMany({})
  await User.deleteMany({})

  const user = {
    username: 'testuser',
    name: 'Test User',
    password: 'sekret'
  }

  await api.post('/api/users').send(user)

  const loginResponse = await api
    .post('/api/login')
    .send({
      username: 'testuser',
      password: 'sekret'
    })

  token = loginResponse.body.token

  const dbUser = await User.findOne({ username: 'testuser' })

  const blogsWithUser = helper.initialBlogs.map(blog => ({
    ...blog,
    user: dbUser._id
  }))

  await Blog.insertMany(blogsWithUser)
})

const assert = require('node:assert')

describe('when there are blogs in db', () => {
  test('blogs are returned as json', async () => {
    await api
      .get('/api/blogs')
      .expect(200)
      .expect('Content-Type', /application\/json/)
  })

  test('all blogs are returned', async () => {
    const response = await api.get('/api/blogs')
    // console.log('Number of blogs returned:', response.body.length)

    assert.strictEqual(response.body.length, helper.initialBlogs.length)
  })

  test('unique identifier of blog posts is named id', async () => {
    const response = await api.get('/api/blogs')

    const blog = response.body[0]

    assert(blog.id)

    assert.strictEqual(blog._id, undefined)
  })
})

describe('addition of a new blog', () => {
  test('a valid blog can be added', async () => {
    const newBlog = {
      title: 'Test add blog with post',
      author: 'Test Author',
      url: 'http://example.com/new',
      likes: 15,
    }

    await api
      .post('/api/blogs')
      .set('Authorization', `Bearer ${token}`)
      .send(newBlog)
      .expect(201)
      .expect('Content-Type', /application\/json/)

    const response = await api.get('/api/blogs')

    assert.strictEqual(response.body.length, helper.initialBlogs.length + 1)

    const titles = response.body.map(b => b.title)
    assert(titles.includes('Test add blog with post'))
  })

  test('if likes property is missing, it defaults to 0', async () => {
    const newBlog = {
      title: 'No likes blog',
      author: 'Test No Likes Author',
      url: 'http://example.com/nolikes'
    }

    const response = await api
      .post('/api/blogs')
      .set('Authorization', `Bearer ${token}`) // ADD THIS
      .send(newBlog)
      .expect(201)
      .expect('Content-Type', /application\/json/)

    assert.strictEqual(response.body.likes, 0)
  })

  test('blog without title is not added', async () => {
    const newBlog = {
      author: 'Test No Title Author',
      url: 'http://example.com/notitle',
      likes: 5,
    }

    await api
      .post('/api/blogs')
      .set('Authorization', `Bearer ${token}`)
      .send(newBlog)
      .expect(400)

    const response = await api.get('/api/blogs')
    assert.strictEqual(response.body.length, helper.initialBlogs.length)
  })


  test('blog without url is not added', async () => {
    const newBlog = {
      title: 'No URL blog',
      author: 'Test No url Author',
      likes: 5,
    }

    await api
      .post('/api/blogs')
      .set('Authorization', `Bearer ${token}`)
      .send(newBlog)
      .expect(400)

    const response = await api.get('/api/blogs')
    assert.strictEqual(response.body.length, helper.initialBlogs.length)
  })

  test('adding a blog fails with 401 if token is not provided', async () => {
    const newBlog = {
      title: 'No token blog',
      author: 'Test',
      url: 'http://example.com'
    }

    await api
      .post('/api/blogs')
      .send(newBlog)
      .expect(401)
  })
})

describe('deletion of a blog', () => {
  test('a blog can be deleted', async () => {
    const blogsAtStart = await Blog.find({})
    const blogToDelete = blogsAtStart[0]

    await api
      .delete(`/api/blogs/${blogToDelete.id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(204)

    const blogsAtEnd = await helper.blogsInDb()

    assert.strictEqual(blogsAtEnd.length, helper.initialBlogs.length - 1)

    const titles = blogsAtEnd.map(b => b.title)
    assert(!titles.includes(blogToDelete.title))
  })
})

describe('updating a blog', () => {

  test('likes of a blog can be updated', async () => {
    const blogsAtStart = await helper.blogsInDb()
    const blogToUpdate = blogsAtStart[0]

    const updatedData = {
      likes: blogToUpdate.likes + 10
    }

    await api
      .put(`/api/blogs/${blogToUpdate.id}`)
      .send(updatedData)
      .expect(200)
      .expect('Content-Type', /application\/json/)

    const blogsAtEnd = await helper.blogsInDb()

    const updatedBlog = blogsAtEnd.find(
      b => b.id === blogToUpdate.id
    )

    assert.strictEqual(
      updatedBlog.likes,
      blogToUpdate.likes + 10
    )
  })

})



after(async () => {
  await mongoose.connection.close()
})



