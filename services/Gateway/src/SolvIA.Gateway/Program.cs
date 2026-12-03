using SolvIA.Shared;

var builder = WebApplication.CreateBuilder(args);
builder.AddServiceDefaults("Gateway");

var app = builder.Build();
app.UseServiceDefaults();

app.Run();
