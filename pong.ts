// __author__: 'Abhishek Shrestha'
// __student_id__: '30995310'

import { from, fromEvent, interval, ReplaySubject } from "rxjs";
import { map, filter, merge, scan } from "rxjs/operators";

function pong() {
  // Inside this function you will use the classes and functions
  // from rx.js
  // to add visuals to the svg element in pong.html, animate them, and make them interactive.
  // Study and complete the tasks in observable exampels first to get ideas.
  // Course Notes showing Asteroids in FRP: https://tgdwyer.github.io/asteroids/
  // You will be marked on your functional programming style
  // as well as the functionality that you implement.
  // Document your code!

  // code references:
  // 1) https://tgdwyer.github.io/asteroids/
  // 2) https://developer.mozilla.org/en-US/docs/Games/Tutorials/2D_Breakout_game_pure_JavaScript/Bounce_off_the_walls
  // 3) https://thecodingpie.com/post/learn-to-code-ping-pong-game-using-javascript-and-html5/

  type Event = "keydown" | "keyup";
  type Key = "ArrowUp" | "ArrowDown";

  // type body that represents an interactable objects (ball and paddles)in the game
  type Body = Readonly<{
    id: string;
    pos: Vec;
    vel: Vec;
    leftHit?: Boolean;
    rightHit?: Boolean;
  }>;

  // type state that represents the games state. Has states of all objects in the game
  type State = Readonly<{
    time: number;
    ball: Body;
    leftPaddle: Body;
    rightPaddle: Body;
    leftScore: number;
    rightScore: number;
    winner: string;
  }>;

  class Tick {
    constructor(public readonly elapsed: number) {}
  }
  class MovePaddle {
    constructor(public readonly direction: number) {}
  }

  const Constants = new (class {
      readonly CanvasSize = 600;
      readonly BallRadius = 10;
      readonly PaddleWidth = 10;
      readonly PaddleHeight = 100;
      readonly PaddleMargin = 15;
      readonly BallVelocity = 3;
      readonly StartTime = 0;
      readonly ElementColor = "#95B3D7";
      readonly svg = document.getElementById("canvas")!;
      readonly LeftPaddleVel = 2.5;
      readonly leftWall = "leftWall";
      readonly rightWall = "rightWall";
    })(),
    // creating a stream for each keyboard event
    // if arrowkey is pressed down, give default paddle velocity.y as declared in Constants class +1 or -1
    // if key is no longer presseed, give velocity.y of 0
    keyObservable = <T>(e: Event, k: Key, result: () => T) =>
      fromEvent<KeyboardEvent>(document, e).pipe(
        filter(({ code }) => code === k),
        filter(({ repeat }) => !repeat),
        map(result)
      ),
    startMoveUp$ = keyObservable(
      "keydown",
      "ArrowUp",
      () => new MovePaddle(-Constants.LeftPaddleVel - 1)
    ),
    startMoveDown$ = keyObservable(
      "keydown",
      "ArrowDown",
      () => new MovePaddle(Constants.LeftPaddleVel + 1)
    ),
    stopMoveUp$ = keyObservable("keyup", "ArrowUp", () => new MovePaddle(0)),
    stopMoveDown$ = keyObservable(
      "keyup",
      "ArrowDown",
      () => new MovePaddle(0)
    );

  // function to create UI elements using createElementsNS
  function createUIElements(s: State) {
    //separator Line
    const line_elem = document.createElementNS(
      Constants.svg.namespaceURI,
      "line"
    );
    line_elem.setAttribute("id", "line_id");
    line_elem.setAttribute("x1", String(Constants.CanvasSize / 2));
    line_elem.setAttribute("y1", String(Constants.PaddleMargin));
    line_elem.setAttribute("x2", String(Constants.CanvasSize / 2));
    line_elem.setAttribute(
      "y2",
      String(Constants.CanvasSize - Constants.PaddleMargin)
    );
    line_elem.setAttribute("stroke", "white");
    Constants.svg.appendChild(line_elem);

    //left paddle
    const leftPaddle_elem = document.createElementNS(
      Constants.svg.namespaceURI,
      "rect"
    );
    leftPaddle_elem.setAttribute("id", "lp_id");
    leftPaddle_elem.setAttribute("x", String(s.leftPaddle.pos.x));
    leftPaddle_elem.setAttribute("y", String(s.leftPaddle.pos.y));
    leftPaddle_elem.setAttribute("width", String(Constants.PaddleWidth));
    leftPaddle_elem.setAttribute("height", String(Constants.PaddleHeight));
    leftPaddle_elem.setAttribute("fill", Constants.ElementColor);
    Constants.svg.appendChild(leftPaddle_elem);

    //right paddle
    const rightPaddle_elem = document.createElementNS(
      Constants.svg.namespaceURI,
      "rect"
    );
    rightPaddle_elem.setAttribute("id", "rp_id");
    rightPaddle_elem.setAttribute("x", String(s.rightPaddle.pos.x));
    rightPaddle_elem.setAttribute("y", String(s.rightPaddle.pos.y));
    rightPaddle_elem.setAttribute("width", String(Constants.PaddleWidth));
    rightPaddle_elem.setAttribute("height", String(Constants.PaddleHeight));
    rightPaddle_elem.setAttribute("fill", Constants.ElementColor);
    Constants.svg.appendChild(rightPaddle_elem);

    //ball
    const ball_elem = document.createElementNS(
      Constants.svg.namespaceURI,
      "circle"
    );
    ball_elem.setAttribute("id", "b_id");
    ball_elem.setAttribute("cx", String(s.ball.pos.x));
    ball_elem.setAttribute("cy", String(s.ball.pos.y));
    ball_elem.setAttribute("r", String(Constants.BallRadius));
    ball_elem.setAttribute("fill", Constants.ElementColor);
    Constants.svg.appendChild(ball_elem);

    // left score
    const leftScore_elem = document.createElementNS(
      Constants.svg.namespaceURI,
      "text"
    );
    leftScore_elem.setAttribute("id", "ls_id");
    leftScore_elem.setAttribute("x", "150");
    leftScore_elem.setAttribute("y", "50");
    leftScore_elem.setAttribute("fill", "#FFFFFF");
    leftScore_elem.setAttribute("font-size", "50px");
    leftScore_elem.textContent = String(s.leftScore);
    Constants.svg.appendChild(leftScore_elem);

    //right score
    const rightScore_elem = document.createElementNS(
      Constants.svg.namespaceURI,
      "text"
    );
    rightScore_elem.setAttribute("id", "rs_id");
    rightScore_elem.setAttribute("x", "450");
    rightScore_elem.setAttribute("y", "50");
    rightScore_elem.setAttribute("fill", "#FFFFFF");
    rightScore_elem.setAttribute("font-size", "50px");
    rightScore_elem.textContent = String(s.rightScore);
    Constants.svg.appendChild(rightScore_elem);
  }

  // function to create object ball of type Body
  function createBall(): Body {
    return <Body>{
      id: "ball_id",
      pos: new Vec(Constants.CanvasSize / 2, Constants.CanvasSize / 2),
      vel: new Vec(Constants.BallVelocity + 0.3, Constants.BallVelocity + 1),
      leftHit: false,
      rightHit: false,
    };
  }

  // function to create object paddle of type Body
  function createPaddle(side: string): Body {
    return <Body>{
      id: side + "_paddle_id",
      pos:
        side === "left"
          ? new Vec(
              Constants.PaddleMargin,
              Constants.CanvasSize / 2 - Constants.PaddleHeight / 2
            )
          : new Vec(
              Constants.CanvasSize -
                Constants.PaddleMargin -
                Constants.PaddleWidth,
              Constants.CanvasSize / 2 - Constants.PaddleHeight / 2
            ),
      vel: Vec.Zero,
    };
  }

  // instance of initial game state of type State. This is what we will be using as reference for our scan function to reduce
  const initialState: State = {
    time: Constants.StartTime,
    ball: createBall(),
    leftPaddle: createPaddle("left"),
    rightPaddle: createPaddle("right"),
    leftScore: 0,
    rightScore: 0,
    winner: "none",
  };

  // function that changes position of supplied paddle and return new paddle position as Vector
  // it adds velocity of paddle to position of paddle to return new position
  // if paddle is touching either edge of the canvas, it keeps paddle at the edge
  const movePaddleInCanvas_posCheck = (p: Body) =>
    p.pos.y <= 0 && p.vel.y < 0
      ? new Vec(p.pos.x, 0)
      : p.pos.y + Constants.PaddleHeight >= Constants.CanvasSize && p.vel.y > 0
      ? new Vec(p.pos.x, Constants.CanvasSize - Constants.PaddleHeight)
      : p.pos.add(p.vel);

  // function that moves left paddle by changing velocity and position and returns the updated left paddle state of type Body
  // takes in previous game state to compare position of ball with position of left paddle
  // first, updates velocity by calling setLeftPaddleVel() funciton
  // then updates position by calling movePaddleInCanvas_posCheck() function
  const moveObjectLeftPaddle = (s: State) =>
    <Body>{
      ...s.leftPaddle,
      vel: setLeftPaddleVel(s),
      pos: movePaddleInCanvas_posCheck(s.leftPaddle),
    };

  // function to change velocity of left paddle and returns velocity as type vector
  // it takes in previous game state and compares position of ball with position of left paddle's center
  // if ball is lower than center, give left paddle the constant leftpaddlevelocity
  // if ball is higher than center, give left paddle the negation of constant leftpaddlevelocity
  // else, don't move left paddle by returning Vec.Zero
  const setLeftPaddleVel = (s: State) =>
    s.ball.pos.y > s.leftPaddle.pos.y + Constants.PaddleHeight / 2
      ? new Vec(0, Constants.LeftPaddleVel)
      : s.ball.pos.y < s.leftPaddle.pos.y + Constants.PaddleHeight / 2
      ? new Vec(0, -Constants.LeftPaddleVel)
      : Vec.Zero;

  // function to move right paddle
  // returns right paddle object as type Body
  // updating its position by calling movePaddleInCanvas_posCheck() function
  const moveObjectRightPaddle = (o: Body) =>
    <Body>{ ...o, pos: movePaddleInCanvas_posCheck(o) };

  // function that checks if ball has hit left wall. takes in ball object of type body and returns boolean
  const hitLeftWall = (b: Body) =>
    b.pos.x + b.vel.x - Constants.BallRadius <= 0 ? true : false;

  // function that checks if ball has hit right wall. takes in ball object of type body and returns boolean
  const hitRightWall = (b: Body) =>
    b.pos.x + b.vel.x + Constants.BallRadius >= Constants.CanvasSize
      ? true
      : false;

  // funciton to change ball velocity. It takes in game state and returns velocity as vector
  // if ball hits top 1/4 part of left or right paddle, velocity.y increases by 2 and negates velocity.x
  // if ball has hit rest of either paddle, it negates velocity.x
  // if ball has hit top or bottom edge, it negates velocity.y
  // else, return ball velocity without manipulating
  const changeVelocityOfBall = (s: State) =>
    // if ball hits top/bottom edge, negate y velocity
    s.ball.pos.y + s.ball.vel.y - Constants.BallRadius <= 0 ||
    s.ball.pos.y + s.ball.vel.y + Constants.BallRadius >= Constants.CanvasSize
      ? new Vec(s.ball.vel.x, -s.ball.vel.y)
      : // if ball hits left edge
      s.ball.leftHit
      ? new Vec(Constants.BallVelocity, Constants.BallVelocity + 1)
      : // if ball hits right edge
      s.ball.rightHit
      ? new Vec(-Constants.BallVelocity, Constants.BallVelocity + 1)
      : // ball hit right paddle's top part and ball is moving down
      s.ball.pos.y + s.ball.vel.y > s.rightPaddle.pos.y + s.rightPaddle.vel.y &&
        s.ball.pos.y + s.ball.vel.y <
          s.rightPaddle.pos.y +
            s.rightPaddle.vel.y +
            Constants.PaddleHeight / 4 &&
        s.rightPaddle.pos.x -
          (s.ball.pos.x + s.ball.vel.x + Constants.BallRadius) <
          4 &&
        s.ball.vel.y > 0
      ? new Vec(-s.ball.vel.x, s.ball.vel.y + 2)
      : // ball hit right paddle's top part and ball is moving up
      s.ball.pos.y + s.ball.vel.y > s.rightPaddle.pos.y + s.rightPaddle.vel.y &&
        s.ball.pos.y + s.ball.vel.y <
          s.rightPaddle.pos.y +
            s.rightPaddle.vel.y +
            Constants.PaddleHeight / 4 &&
        s.rightPaddle.pos.x -
          (s.ball.pos.x + s.ball.vel.x + Constants.BallRadius) <
          4 &&
        s.ball.vel.y < 0
      ? new Vec(-s.ball.vel.x, s.ball.vel.y - 2)
      : // ball hits rest of right paddle
      s.ball.pos.y + s.ball.vel.y >=
          s.rightPaddle.pos.y +
            s.rightPaddle.vel.y +
            Constants.PaddleHeight / 4 &&
        s.ball.pos.y + s.ball.vel.y <
          s.rightPaddle.pos.y + s.rightPaddle.vel.y + Constants.PaddleHeight &&
        s.rightPaddle.pos.x -
          (s.ball.pos.x + Constants.BallRadius + s.ball.vel.x) <
          4
      ? new Vec(-s.ball.vel.x, s.ball.vel.y)
      : // ball hits left paddle's top part and ball is moving down
      s.ball.pos.y + s.ball.vel.y > s.leftPaddle.pos.y + s.leftPaddle.vel.y &&
        s.ball.pos.y + s.ball.vel.y <
          s.leftPaddle.pos.y +
            s.leftPaddle.vel.y +
            Constants.PaddleHeight / 4 &&
        s.ball.pos.x -
          Constants.BallRadius +
          s.ball.vel.x -
          (s.leftPaddle.pos.x + Constants.PaddleWidth) <
          4 &&
        s.ball.vel.y > 0
      ? new Vec(-s.ball.vel.x, s.ball.vel.y + 2)
      : // ball hit left paddle's top part and ball is moving up
      s.ball.pos.y + s.ball.vel.y > s.leftPaddle.pos.y + s.leftPaddle.vel.y &&
        s.ball.pos.y + s.ball.vel.y <
          s.leftPaddle.pos.y +
            s.leftPaddle.vel.y +
            Constants.PaddleHeight / 4 &&
        s.ball.pos.x -
          Constants.BallRadius +
          s.ball.vel.x -
          (s.leftPaddle.pos.x + Constants.PaddleWidth) <
          4 &&
        s.ball.vel.y < 0
      ? new Vec(-s.ball.vel.x, s.ball.vel.y - 2)
      : // ball hits rest of left paddle
      s.ball.pos.y + s.ball.vel.y >=
          s.leftPaddle.pos.y +
            s.leftPaddle.vel.y +
            Constants.PaddleHeight / 4 &&
        s.ball.pos.y + s.ball.vel.y <=
          s.leftPaddle.pos.y + Constants.PaddleHeight + s.leftPaddle.vel.y &&
        s.ball.pos.x -
          Constants.BallRadius +
          s.ball.vel.x -
          (s.leftPaddle.pos.x + Constants.PaddleWidth) <
          4
      ? new Vec(-s.ball.vel.x, s.ball.vel.y)
      : // else, return ball velocity without changing
        s.ball.vel;

  // function that takes in ball's state as type body
  // checks if ball has touched left/right edge by comparing it's velocity to offBoundsLeft or offBoundsRight
  // if it has, relocate ball to center of the screen
  // else, add position of ball with velocity of ball
  // returns new position as type vector
  const ballPositioninCanvas = (p: Body) =>
    p.leftHit || p.rightHit
      ? initialState.ball.pos
      : // p.vel === Vec.offBoundsLeft || p.vel == Vec.offBoundsRight? initialState.ball.pos
        p.pos.add(p.vel);

  // function to move ball that takes in the entire game state and returns updated ball state as type Body
  // first updates velocity of ball by calling changeBallVelocity()
  // then updates position of ball by calling ballPositioninCanvas
  const moveObjectBall = (s: State) =>
    <Body>{
      ...s.ball,
      leftHit: hitLeftWall(s.ball),
      rightHit: hitRightWall(s.ball),
      vel: changeVelocityOfBall(s),
      pos: ballPositioninCanvas(s.ball),
    };

  // function to update and return new game state.
  // The returned game state from this function is passed to updateView, which manipulates UI elements of the game accordingly
  // updates all elements in the game state mostly using functions
  const tick = (s: State, elapsed: number) =>
    <State>{
      ...s,
      time: elapsed,
      ball: moveObjectBall(s),
      leftPaddle: moveObjectLeftPaddle(s),
      rightPaddle: moveObjectRightPaddle(s.rightPaddle),
      leftScore:
        s.ball.pos.x + Constants.BallRadius >= Constants.CanvasSize
          ? s.leftScore + 1
          : s.leftScore,
      rightScore:
        s.ball.pos.x - Constants.BallRadius <= 0
          ? s.rightScore + 1
          : s.rightScore,
      winner:
        s.leftScore >= 7 ? "Opponent" : s.rightScore >= 7 ? "Player" : s.winner,
    };

  // accumulator function passed to scan
  // takes in the previous game state and event type as arguments
  // if event is a keyboardEvent, change velocity of user controlled right paddle
  // if event is an interval event (Tick), call tick function which will update and return new game state
  const reduceState = (s: State, e: Tick | MovePaddle) =>
    e instanceof MovePaddle
      ? {
          ...s,
          rightPaddle: {
            ...s.rightPaddle,
            vel: new Vec(s.rightPaddle.vel.x, e.direction),
          },
        }
      : tick(s, e.elapsed);

  // function to update the attributes of UI elements according to current game state
  function updateView(s: State): void {
    // updating right paddle
    const rightPaddle_elem = document.getElementById("rp_id");
    rightPaddle_elem.setAttribute("x", String(s.rightPaddle.pos.x));
    rightPaddle_elem.setAttribute("y", String(s.rightPaddle.pos.y));

    // update left paddle
    const leftPaddle_elem = document.getElementById("lp_id");
    leftPaddle_elem.setAttribute("x", String(s.leftPaddle.pos.x));
    leftPaddle_elem.setAttribute("y", String(s.leftPaddle.pos.y));

    //updating ball
    const ball_elem = document.getElementById("b_id");
    ball_elem.setAttribute("cx", String(s.ball.pos.x));
    ball_elem.setAttribute("cy", String(s.ball.pos.y));

    //update left score
    const leftScore_elem = document.getElementById("ls_id");
    leftScore_elem.textContent = String(s.leftScore);

    //update right score
    const rightScore_elem = document.getElementById("rs_id");
    rightScore_elem.textContent = String(s.rightScore);

    //check if there is winner. if there is, end game by unsubscribing to game stream and display winner
    if (s.winner !== "none") {
      game$.unsubscribe();
      const showWinner = document.createElementNS(
        Constants.svg.namespaceURI,
        "text"
      );
      showWinner.setAttribute("id", "show_id");
      showWinner.setAttribute("x", String(Constants.CanvasSize / 5 + 3));
      showWinner.setAttribute("y", String(Constants.CanvasSize / 2));
      showWinner.setAttribute("fill", "red");
      showWinner.setAttribute("font-size", "60px");
      showWinner.textContent = s.winner + " wins";
      Constants.svg.appendChild(showWinner);

      //create new text element to display "click here to restart"
      const restart_elem = document.createElementNS(
        Constants.svg.namespaceURI,
        "text"
      );
      restart_elem.setAttribute("id", "res_id");
      restart_elem.setAttribute("x", String(Constants.CanvasSize / 4 + 3));
      restart_elem.setAttribute("y", String((Constants.CanvasSize / 4) * 3));
      restart_elem.setAttribute("fill", Constants.ElementColor);
      restart_elem.setAttribute("font-size", "30px");
      restart_elem.textContent = "click here to restart";
      Constants.svg.appendChild(restart_elem);

      // new mouseEvent observable stream that allows user to restart the game. this simply detaches all elements currently loaded into the svg and calls pong() when player clicks on restart_elem created above
      const mousedown$ = fromEvent(restart_elem, "mousedown");
      mousedown$.subscribe((_) => {
        Constants.svg.removeChild(rightPaddle_elem);
        Constants.svg.removeChild(leftPaddle_elem);
        Constants.svg.removeChild(ball_elem);
        Constants.svg.removeChild(rightScore_elem);
        Constants.svg.removeChild(leftScore_elem);
        Constants.svg.removeChild(showWinner);
        Constants.svg.removeChild(restart_elem);
        pong();
      });
    }
  }

  // main Game Action

  // drawing UI elements on canvas
  // creating a observable game stream of interval, which will have stream of numbers that are emitted every 10ms
  // each element in the game stream will be mapped to form a new instance of Tick
  // merge all keyboard events streams into the main game stream
  // apply scan function to the main game stream by passing in the initial game state and applying funciton reduce state
  // finally subscribe to function update view, which simply manipulates the UI elements in the svg, so that user can see changes

  createUIElements(initialState);
  const game$ = interval(10)
    .pipe(
      map((elapsed) => new Tick(elapsed)),
      merge(startMoveUp$, startMoveDown$, stopMoveUp$, stopMoveDown$),
      scan(reduceState, initialState)
    )
    .subscribe(updateView);
}

// the following simply runs your pong function on window load.  Make sure to leave it in place.
if (typeof window != "undefined")
  window.onload = () => {
    pong();
  };

/** Vector class from https://tgdwyer.github.io/asteroids/  */
class Vec {
  constructor(public readonly x: number = 0, public readonly y: number = 0) {}
  add = (b: Vec) => new Vec(this.x + b.x, this.y + b.y);
  sub = (b: Vec) => this.add(b.scale(-1));
  len = () => Math.sqrt(this.x * this.x + this.y * this.y);
  scale = (s: number) => new Vec(this.x * s, this.y * s);
  static Zero = new Vec();
}
