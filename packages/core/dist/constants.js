export var MessageType;
(function (MessageType) {
    // Node → Gateway
    MessageType["NODE_HELLO"] = "NODE_HELLO";
    MessageType["AGENT_REGISTER"] = "AGENT_REGISTER";
    MessageType["AGENT_MSG"] = "AGENT_MSG";
    MessageType["TOOL_RESULT"] = "TOOL_RESULT";
    MessageType["SESSION_JOIN"] = "SESSION_JOIN";
    MessageType["SESSION_LEAVE"] = "SESSION_LEAVE";
    MessageType["MEMORY_READ"] = "MEMORY_READ";
    MessageType["MEMORY_WRITE"] = "MEMORY_WRITE";
    MessageType["PING"] = "PING";
    // Gateway → Node
    MessageType["NODE_WELCOME"] = "NODE_WELCOME";
    MessageType["AGENT_REGISTERED"] = "AGENT_REGISTERED";
    MessageType["TOOL_INVOKE"] = "TOOL_INVOKE";
    MessageType["SESSION_JOINED"] = "SESSION_JOINED";
    MessageType["SESSION_LEFT"] = "SESSION_LEFT";
    MessageType["MEMORY_DATA"] = "MEMORY_DATA";
    MessageType["ROUTING_UPDATE"] = "ROUTING_UPDATE";
    MessageType["PONG"] = "PONG";
    MessageType["ERROR"] = "ERROR";
    // Streaming
    MessageType["MSG_CHUNK"] = "MSG_CHUNK";
    MessageType["MSG_END"] = "MSG_END";
    // Gateway ↔ Gateway
    MessageType["GW_HELLO"] = "GW_HELLO";
    MessageType["GW_WELCOME"] = "GW_WELCOME";
    MessageType["GW_ROUTE"] = "GW_ROUTE";
    MessageType["GW_SYNC"] = "GW_SYNC";
    MessageType["GW_PING"] = "GW_PING";
    MessageType["GW_PONG"] = "GW_PONG";
})(MessageType || (MessageType = {}));
export var ErrorCode;
(function (ErrorCode) {
    ErrorCode["UNAUTHORIZED"] = "UNAUTHORIZED";
    ErrorCode["NOT_FOUND"] = "NOT_FOUND";
    ErrorCode["INVALID_MESSAGE"] = "INVALID_MESSAGE";
    ErrorCode["AGENT_UNREACHABLE"] = "AGENT_UNREACHABLE";
    ErrorCode["INTERNAL"] = "INTERNAL";
    ErrorCode["PERMISSION_DENIED"] = "PERMISSION_DENIED";
    ErrorCode["RATE_LIMITED"] = "RATE_LIMITED";
})(ErrorCode || (ErrorCode = {}));
//# sourceMappingURL=constants.js.map