let selectedUser = null
let drinksData = {}

async function loadUsers() {
  try {
    let res = await fetch("https://crm.skch.cz/ajax0/procedure.php?cmd=getPeopleList")
    let text = await res.text()
    let data = JSON.parse(text)

    let users = Object.values(data)

    let usersDiv = document.getElementById("users")
    usersDiv.innerHTML = ""

    let savedUser = localStorage.getItem("user")

    users.forEach(user => {
      let label = document.createElement("label")

      let checked = savedUser == user.ID ? "checked" : ""

      label.innerHTML = `
        <input type="radio" name="user" value="${user.ID}" ${checked}>
        ${user.name}
      `

      if (savedUser == user.ID) {
        selectedUser = user.ID
      }

      label.querySelector("input").addEventListener("change", () => {
        selectedUser = user.ID
        localStorage.setItem("user", user.ID)
        document.cookie = "user=" + user.ID
      })

      usersDiv.appendChild(label)
    })

  } catch (err) {
    console.error("Chyba users:", err)
  }
}

async function loadDrinks() {
  try {
    let res = await fetch("https://crm.skch.cz/ajax0/procedure.php?cmd=getTypesList")
    let text = await res.text()
    let data = JSON.parse(text)

    let drinks = Object.values(data)

    let drinksDiv = document.getElementById("drinks")
    drinksDiv.innerHTML = ""

    drinks.forEach(drink => {
      drinksData[drink.typ] = 0

      let div = document.createElement("div")
      div.className = "drink"

      let name = document.createElement("span")
      name.innerText = drink.typ

      let minus = document.createElement("button")
      minus.innerText = "-"

      let count = document.createElement("span")
      count.innerText = "0"

      let plus = document.createElement("button")
      plus.innerText = "+"

      minus.onclick = () => {
        if (drinksData[drink.typ] > 0) {
          drinksData[drink.typ]--
          count.innerText = drinksData[drink.typ]
        }
      }

      plus.onclick = () => {
        drinksData[drink.typ]++
        count.innerText = drinksData[drink.typ]
      }

      div.appendChild(name)
      div.appendChild(minus)
      div.appendChild(count)
      div.appendChild(plus)

      drinksDiv.appendChild(div)
    })

  } catch (err) {
    console.error("Chyba drinks:", err)
  }
}

function odeslat() {
  if (!selectedUser) {
    alert("Vyber uživatele!")
    return
  }

  let data = {
    user: selectedUser,
    drinks: []
  }

  for (let type in drinksData) {
    data.drinks.push({
      type: type,
      value: drinksData[type]
    })
  }

  fetch("https://crm.skch.cz/ajax0/procedure.php?cmd=saveDrinks", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(data)
  })
  .then(res => {
    if (!res.ok) throw new Error("API error")
    return res.text()
  })
  .then(res => {
    alert("Odesláno!")
  })
  .catch(err => {
    console.warn("Offline – ukládám do localStorage")

    let queue = JSON.parse(localStorage.getItem("offlineData") || "[]")
    queue.push(data)
    localStorage.setItem("offlineData", JSON.stringify(queue))

    alert("Uloženo offline, odešle se později")
  })
}

function odesliOfflineData() {
  let queue = JSON.parse(localStorage.getItem("offlineData") || "[]")

  if (queue.length === 0) return

  console.log("Odesílám offline data:", queue)

  queue.forEach(data => {
    fetch("https://crm.skch.cz/ajax0/procedure.php?cmd=saveDrinks", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(data)
    })
    .then(res => res.text())
    .then(res => {
      console.log("Odesláno:", res)
    })
  })

  localStorage.removeItem("offlineData")
}

loadUsers()
loadDrinks()
odesliOfflineData()