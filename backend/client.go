package main

import (
	"log"
	"net/http"

	"github.com/gorilla/websocket"
)

// Upgrader upgrades the HTTP connection to a WebSocket connection
var upgrader = websocket.Upgrader{
	ReadBufferSize:  1024,
	WriteBufferSize: 1024,
	// ALLOW CORS: Crucial for connecting React (localhost:3000) to Go (localhost:8080)
	CheckOrigin: func(r *http.Request) bool { return true },
}

// Client represents a single chatting user
type Client struct {
	hub  *Hub
	conn *websocket.Conn
	send chan []byte // A channel for sending messages TO this specific user
}

// readPump pumps messages from the websocket connection to the hub.
// (The user types something -> It goes to the Hub)
func (c *Client) readPump() {
	defer func() {
		c.hub.unregister <- c
		c.conn.Close()
	}()
	for {
		_, message, err := c.conn.ReadMessage()
		if err != nil {
			if websocket.IsUnexpectedCloseError(err, websocket.CloseGoingAway, websocket.CloseAbnormalClosure) {
				log.Printf("error: %v", err)
			}
			break
		}
		// Send the message to the Hub's broadcast channel
		c.hub.broadcast <- message
	}
}

// writePump pumps messages from the hub to the websocket connection.
// (The Hub has a message -> It goes to the user's screen)
func (c *Client) writePump() {
	defer func() {
		c.conn.Close()
	}()
	for {
		select {
		case message, ok := <-c.send:
			if !ok {
				// The hub closed the channel.
				c.conn.WriteMessage(websocket.CloseMessage, []byte{})
				return
			}

			w, err := c.conn.NextWriter(websocket.TextMessage)
			if err != nil {
				return
			}
			w.Write(message)

			if err := w.Close(); err != nil {
				return
			}
		}
	}
}

// serveWs handles websocket requests from the peer.
func serveWs(hub *Hub, w http.ResponseWriter, r *http.Request) {
	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		log.Println(err)
		return
	}
	client := &Client{hub: hub, conn: conn, send: make(chan []byte, 256)}
	client.hub.register <- client

	// Allow collection of memory by starting goroutines
	go client.writePump()
	go client.readPump()
}