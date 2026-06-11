# Pong using Functional Reactive Programming

<img src="assets/pong.png" width="650" alt="Pong game screenshot" />

### 1. Introduction

This is a report explaining how I designed my Pong game using functional reactive programming
techniques and following the model-view-controller design pattern. I will first describe how the game is
played. The player controls the right paddle, whereas the left paddle follows the ball along the y-axis
at a certain velocity, which I believe is playable against. The ball is served to either paddle and
bounces off the top/bottom walls and the paddles. The ball’s y velocity increases if it hits the top 1/4th
part of the paddle. The score increments for each player when the ball touches the left or right wall
accordingly. The first to get a score of 7 wins the game, and the user will then be prompted to restart
the game, which can be initiated by a mouse click.

In this report, I have summarized my code logic, highlighted interesting parts of my game and
explained how I have managed my game state while following strict functional reactive programming
style.

### 2. Summary and Design Decisions

The Pong that I have built is heavily inspired by Tim Dwger’s Observable Asteroids. I have used rxjs
for main observable implementation. The game has a single game stream of intervals, which is an
observable that emits numbers every 10ms. I have chosen 10ms intervals for smooth gameplay.
Other observable streams are used to handle keyboard events for arrow keys. One for keydown and
one for key up for each key. These are made using the keyObservable() function, which makes all
keyboard event observables similar in design and easy to manage.These streams are merged into the
main game stream.There is a separate observable stream for a mousedown event at the end of the
game, that allows the player to restart the game by clicking on the displayed text.

I first created all objects on the svg canvas using createUIElements() function. Then, the main game
stream, as described above, starts. Every 10ms, the game stream uses functions map, merge and
scan in order to update the game state. The initial game state is passed as seed to the accumulator
function reduceState() in the scan function in order to create a new game state based on the previous
game state.

To update the score, I just checked if the position of the ball + velocity of the ball is more than canvas
size or less than 0, and if it is, then I update left and right score accordingly. This is updated in the
tick() function, which is called every 10ms from reduceState(). It is where I manipulate most of my
game state. To check if the ball should be served to the left or right paddle, I have used leftHit and
rightHit boolean properties of the ball. If either is true, I center the ball. If rightHit is true, the ball
collides with the right wall, so I serve the ball towards the left by negating the ball's x-velocity. I have
used these boolean properties for the ball because I found them easy to manage and it made my
code simpler.

For controlling the right paddle via keyboard inputs, whenever the arrow keys are pressed, I set the
y-velocity of the paddle as positive or negative (up or down) in the game state. If the paddle is in the
canvas (which I have checked using another function), I update the position of the paddle by adding
its current position to its velocity. In order to move the ball, I created the moveBallObject() function
that takes in the entire game state. As mentioned above, I first checked if the ball hit any wall. Then I
updated the ball's velocity via changeVelocityOfBall(). This function is simply a series of ternary
conditions, that checks ball’s position and velocity with the position and velocity of each paddle and
canvas boundaries. Depending on the conditions I have programmed the ball to bounce by negating
the x or y velocity of the ball. If the ball hits the top 1/4th of the paddles, the y velocity of the ball
increases by 2 in the appropriate direction.

I have created a Constants class in order to store all my constants at the same place for easy access.
To restart once the game is over, I appended a text element at the bottom of the svg canvas saying
“ click here to restart ”, and I created a new mousedown event set to work only at the new text
element. If the user clicked on the text element, my observable stream would fire, and the subscribe
call simply removed all currently loaded svg elements from the canvas and called pong(), which would
successfully restart the game. I have given a detailed explanation of each function in code comments.

### 3. Use of functional reactive programming style

The game follows the model-view-controller design pattern. Based on what the user sees on screen,
they will use the provided controllers (that handle inputs) in order to manipulate the state of the game.
I have used observable streams instead of a basic game loop in order to follow strict functional
reactive programming and functional purity. So, I don’t actually update the same game state, but
instead, make a new game state based on the previous game state, everytime. This allows for
referential transparency, and makes game state management and debugging quite easy. Once the
new game state is available, it is used to update the view accordingly, so the user can see changes
and provide inputs again.

I have merged my keyboard event observable streams to my original game stream using merge from
rxjs, that allows asynchronous events to be merged in the order they arrive. This allows me to update
the game state according to the actual order of user inputs and time intervals, which leads to
responsive gameplay.

### 4. Game State Management

I have used multiple user defined types, such as: Event, Key, Body and State. These user defined
types have helped me structure my code and manage game state more efficiently. Using these user
defined types also helped me avoid errors via typescript checks (type annotations). I have also added
‘Readonly<>’ in front of these types to reduce side effects by ensuring immutability. I have used
generic type T in my keyObservable() function in order to make new objects of different types as
required.

Body is a type that I have defined for managing the state of the ball and paddles. The main properties
are pos (position) and vel (velocity), which take Vector Objects as defined in the Vec class, and
optional leftHit and rightHit booleans, which I have only used for my ball. To manipulate the state of
my ball and paddles, I only change these properties. Another important type I have created is State. I
use this for managing the state of the entire game. So, it contains the ball and both paddles (of type
Body) along with the scores and winner. The initial game state has been initialized by creating all the
required objects and giving them default value (eg. positioning ball at the center of the canvas).

As I have followed strict functional reactive programming, maintaining the game state has been fairly
simple. After the observable streams have been merged into the main game stream, I just pass my
accumulator function reduceState() and initial game state (seed) to the scan function, which reduces
and transforms my game state. It takes the previous game state, and returns a new game state with
updated attributes (for eg. new position of paddles according to keyboard inputs). Then, I pass the
new game state to my impure updateView() function in subscribe, in order to update the attributes of
my svg elements. This is the only other impure function, except for createUIElements(), in my
program, which allows me to say I have followed good functional reactive programming practices to
manage my game state.

### 5. Conclusion

Functional reactive programming is a very powerful tool that allows for clean and pure code that is
structurally robust. I have discovered that the rxjs libraries are very rich and provide tons of useful
functions that allow me to manipulate my observable streams however I want. I found the
model-view-controller design pattern to be a complete way of handling user interactions and creating
responsive games as well as user interfaces. I have understood functional programming better, and
appreciate pure functions as they don’t create unwanted side effects. I will be using functional reactive
programming more often so that I can create programs with better state management and
functionality.

### 6. References

1. https://tgdwyer.github.io/asteroids/
2. https://developer.mozilla.org/en-US/docs/Games/Tutorials/2D_Breakout_game_pure_JavaScript/Bounce_off_the_walls
