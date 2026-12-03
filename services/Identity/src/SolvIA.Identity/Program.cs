using SolvIA.Shared;

var builder = WebApplication.CreateBuilder(args);
builder.AddServiceDefaults("Identity");

var app = builder.Build();
app.UseServiceDefaults();

app.Run();
